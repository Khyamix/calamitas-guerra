import { lojaLocal, lojaFirebase, APAGAR } from './store.js';

const G = window.GUERRA;
const LUGARES = ['insetos', 'crustaceos'];
const NOMES = { insetos: 'Insetos', crustaceos: 'Crustáceos', neutro: 'Rebeldes' };
const SLOTS = [[-42, -6], [-14, -6], [14, -6], [42, -6], [-42, 24], [-14, 24], [14, 24], [42, 24]];
const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = () => Math.random().toString(36).slice(2, 8);

let loja = null; let cod = null; let S = null; let P = null; let meuLugar = null;
let desligar = []; let desligarPriv = null; let arrastando = null; let aba = 'tabuleiro';

// ---------- utilidades de estado ----------
const regiao = (id) => G.regioes.find((r) => r.id === id);
const centro = (id) => { const r = regiao(id); return { x: r.left + 98, y: r.top + 92 }; };
const uidDe = (lugar) => (loja.modo === 'local' ? 'local-' + lugar : loja.uid);
const lugaresQuePosso = () => (loja.modo === 'local' ? LUGARES : (meuLugar ? [meuLugar] : []));
const ocupados = () => LUGARES.filter((l) => S && S.lugares && S.lugares[l]);

function estadoInicial() {
  const pecas = {}; const vida = {};
  G.regioes.forEach((r) => { vida['r' + r.id] = r.vida; });
  const usados = {};
  const por = (t, dono, rid) => {
    const n = usados[rid] = (usados[rid] || 0) + 1; const c = centro(rid); const s = SLOTS[(n - 1) % SLOTS.length];
    pecas[t[0] + rnd()] = { t, dono, x: c.x + s[0], y: c.y + s[1] };
  };
  LUGARES.forEach((l) => {
    const N = G.nacoes[l];
    por('heroi', l, N.capital); for (let i = 0; i < 4; i++) por('unidade', l, N.capital);
    N.trabalhadoresIniciais.forEach((rid) => por('trabalhador', l, rid));
  });
  G.regioes.filter((r) => r.rebeldes).forEach((r) => { for (let i = 0; i < r.rebeldes; i++) por('rebelde', 'neutro', r.id); });
  const jog = {};
  LUGARES.forEach((l) => { jog[l] = { sup: 3, pv: 0, xp: 0, ultima: '', marc: {} }; });
  return {
    v: 1, criado: Date.now(), lugares: { insetos: '', crustaceos: '' }, estacao: 0, vida, pecas, jog,
    ordensRevelar: false, batalha: { ativa: false, regiao: '', escolheu: {}, revelar: false, mostrou: {} }, log: {},
  };
}
const privadoInicial = () => ({ mao: { usadas: {}, escolhida: '' }, ordens: {} });

async function mudar(patch, msg) {
  if (msg) {
    const t = Date.now(); patch['log.' + t + '_' + rnd()] = { t, m: msg };
    const chaves = Object.keys((S && S.log) || {}).sort();
    chaves.slice(0, Math.max(0, chaves.length - 40)).forEach((k) => { patch['log.' + k] = APAGAR; });
  }
  if (!Object.keys(patch).length) return;
  try { await loja.atualizar(cod, patch); } catch (e) { aviso('Não consegui salvar: ' + (e.message || e)); console.error(e); }
}
const quem = () => (meuLugar ? NOMES[meuLugar] : 'Espectador');

// ---------- entrada ----------
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = !t; if (t) setTimeout(() => { if (a.textContent === t) a.hidden = true; }, 6000); }

async function iniciarLoja(modo) {
  $('#lobby-status').textContent = modo === 'local' ? '' : 'Conectando…';
  try { loja = modo === 'local' ? lojaLocal() : await lojaFirebase(); $('#lobby-status').textContent = ''; return true; } catch (e) {
    console.error(e); $('#lobby-status').textContent = 'Não consegui conectar ao Firebase (' + (e.message || e) + '). Use "Testar sozinho" ou confira as regras do Firestore.'; return false;
  }
}
const novoCodigo = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');

async function criar(modo) {
  if (!(await iniciarLoja(modo))) return;
  let c = modo === 'local' ? 'LOCAL' : novoCodigo();
  if (modo !== 'local') { for (let i = 0; i < 5 && (await loja.existe(c)); i++) c = novoCodigo(); }
  await loja.criar(c, estadoInicial());
  entrar(c);
}
async function entrarCodigo() {
  const c = $('#cod-entrar').value.trim().toUpperCase();
  if (c.length !== 4) { $('#lobby-status').textContent = 'O código tem 4 letras.'; return; }
  if (!(await iniciarLoja('online'))) return;
  if (!(await loja.existe(c))) { $('#lobby-status').textContent = 'Mesa ' + c + ' não encontrada.'; return; }
  entrar(c);
}
function entrar(c) {
  cod = c; $('#lobby').hidden = true; $('#mesa').hidden = false;
  history.replaceState(null, '', loja.modo === 'local' ? '?local=1' : '?mesa=' + c);
  desligar.forEach((f) => f()); desligar = [loja.ouvir(cod, (d) => { if (!d) { aviso('A mesa foi apagada ou não pôde ser lida.'); return; } S = d; aoMudar(); })];
  if (loja.modo === 'local') sentar('insetos');
}
async function sentar(lugar, forcar) {
  if (!S) { setTimeout(() => sentar(lugar, forcar), 100); return; }
  if (loja.modo === 'local') loja.trocarUid('local-' + lugar);
  const uid = uidDe(lugar);
  if (loja.modo !== 'local' && S.lugares[lugar] && S.lugares[lugar] !== uid && !forcar) return;
  meuLugar = lugar;
  if (!(await loja.lerPrivado(cod, uid))) await loja.criarPrivado(cod, uid, privadoInicial());
  if (S.lugares[lugar] !== uid) await mudar({ ['lugares.' + lugar]: uid }, NOMES[lugar] + ' sentou à mesa.');
  if (desligarPriv) desligarPriv();
  desligarPriv = loja.ouvirPrivado(cod, uid, (d) => { P = d; render(); });
  render();
}

// ---------- reações automáticas (revelar ordens e cartas) ----------
let reagindo = false; let pendente = false;
async function aoMudar() {
  if (S && loja.modo !== 'local' && !meuLugar) { const l = LUGARES.find((x) => S.lugares[x] === loja.uid); if (l) { sentar(l); return; } }
  render();
  if (!S) return;
  if (reagindo) { pendente = true; return; }
  reagindo = true;
  try { await reagir(); } finally {
    reagindo = false;
    if (pendente) { pendente = false; aoMudar(); }
  }
}
async function reagir() {
  {
    // ordens: quando alguém pede para revelar, cada um grava o tipo das suas
    if (S.ordensRevelar) {
      for (const l of lugaresQuePosso()) {
        const ocultas = Object.entries(S.pecas || {}).filter(([, p]) => p.t === 'ordem' && p.dono === l && !p.tipo);
        if (!ocultas.length) continue;
        const pv = await loja.lerPrivado(cod, uidDe(l)); if (!pv) continue;
        const patch = {}; ocultas.forEach(([id]) => { const k = pv.ordens && pv.ordens[id]; if (k !== undefined) patch['pecas.' + id + '.tipo'] = G.ordens[k].tipo; });
        if (Object.keys(patch).length) await mudar(patch);
      }
    }
    // batalha: com todos que estão sentados tendo escolhido, revela
    const b = S.batalha || {};
    if (b.ativa && !b.revelar) {
      const sent = ocupados(); if (sent.length && sent.every((l) => b.escolheu && b.escolheu[l])) await mudar({ 'batalha.revelar': true }, 'Cartas de combate reveladas.');
    }
    if (b.ativa && b.revelar) {
      for (const l of lugaresQuePosso()) {
        if (b.mostrou && b.mostrou[l]) continue;
        const pv = await loja.lerPrivado(cod, uidDe(l)); if (!pv || !pv.mao || !pv.mao.escolhida) continue;
        const id = pv.mao.escolhida; const usadas = Object.assign({}, pv.mao.usadas, { [id]: true });
        const todas = G.nacoes[l].cartas.every((c) => usadas[c.id]);
        await loja.atualizarPrivado(cod, uidDe(l), { 'mao.escolhida': '', 'mao.usadas': todas ? {} : usadas });
        await mudar({ ['batalha.mostrou.' + l]: id }, todas ? NOMES[l] + ' usou as 6 cartas: todas voltam para a mão.' : null);
      }
    }
  }
}

// ---------- desenho ----------
function render() {
  if (!S) return;
  renderTopo(); renderMapa(); renderPainel(); renderBatalha(); renderLog();
}
function renderTopo() {
  const e = S.estacao; const est = G.estacoes[Math.min(e, 3)];
  $('#topo-info').innerHTML = `<strong>Mesa ${esc(cod)}</strong>${loja.modo === 'local' ? ' · teste local' : ''} · ${esc(G.versao)}`;
  $('#estacoes').innerHTML = G.estacoes.map((x, i) => `<div class="est${i === e ? ' atual' : ''}${i < e ? ' passada' : ''}"><strong>${esc(x.nome)}</strong><span>Vida máx. ${G.vidaMaxPorEstacao[i]}</span></div>`).join('') +
    `<button data-acao="fim-estacao" class="btn">${e >= 3 ? 'Fim do jogo' : 'Encerrar ' + esc(est.nome.toLowerCase())}</button>`;
  $('#est-efeito').textContent = est.efeito;
  $('#lugar').innerHTML = loja.modo === 'local'
    ? `Jogando como <strong style="color:${G.nacoes[meuLugar || 'insetos'].cor}">${esc(quem())}</strong> <button class="btn mini" data-acao="trocar-lugar">Trocar de lado</button>`
    : (meuLugar ? `Você joga com <strong style="color:${G.nacoes[meuLugar].cor}">${esc(quem())}</strong>` : 'Escolha um lado no painel');
}

function renderMapa() {
  const mapa = $('#mapa');
  if (!mapa.dataset.pronto) {
    mapa.innerHTML = G.regioes.map((r) => `<div class="hex" data-r="${r.id}" style="left:${r.left}px;top:${r.top}px;background:${r.capital ? G.terrenos.capital : G.terrenos[r.terreno]};${r.capital ? 'color:#fff' : ''}">
      <div class="hn">${r.id}</div><div class="ht">${esc(r.nome)}</div>
      <div class="hv">${r.capital ? 'Capital · ' + esc(NOMES[r.capital]) : esc(r.terreno.replace('agua', 'água').replace('ruina', 'ruína')) + (r.ficha ? ' · ficha ' + r.ficha : '')}${r.poi ? ' · <strong>PI</strong>' : ''}</div>
      <div class="vida" data-vida="${r.id}"></div></div>`).join('') + '<div id="pecas"></div>';
    mapa.dataset.pronto = '1';
  }
  const max = G.vidaMaxPorEstacao[Math.min(S.estacao, 3)];
  G.regioes.forEach((r) => {
    const v = (S.vida || {})['r' + r.id] ?? 0; const el = mapa.querySelector(`[data-vida="${r.id}"]`);
    el.innerHTML = [1, 2, 3].map((i) => `<button class="pt${i <= v ? ' cheio' : ''}${i > max ? ' bloq' : ''}" data-acao="vida" data-r="${r.id}" data-v="${i}" title="Vida ${i}" aria-label="Vida ${i} na região ${r.id}"></button>`).join('') + (v === 0 ? '<span class="devast">devastada</span>' : '');
  });
  const camada = $('#pecas'); const vistos = new Set();
  Object.entries(S.pecas || {}).forEach(([id, p]) => {
    vistos.add(id);
    let el = camada.querySelector(`[data-id="${id}"]`);
    if (!el) { el = document.createElement('div'); el.dataset.id = id; el.addEventListener('pointerdown', iniciarArraste); camada.appendChild(el); }
    if (arrastando && arrastando.id === id) return;
    const N = G.nacoes[p.dono];
    const cor = N ? N.cor : '#6b6b6b';
    let rot = ''; let cls = 'peca ' + p.t;
    if (p.t === 'heroi') rot = 'H'; else if (p.t === 'trabalhador') rot = 'T'; else if (p.t === 'larva') rot = 'L'; else if (p.t === 'guarda') rot = 'G'; else if (p.t === 'rebelde') rot = 'R';
    if (p.t === 'ordem') {
      if (p.tipo) { rot = (G.ordens.find((o) => o.tipo === p.tipo) || {}).curto || '?'; cls += ' revelada'; } else {
        const k = P && P.ordens && P.ordens[id];
        if (meuLugar === p.dono && k !== undefined) { rot = G.ordens[k].curto; cls += ' minha'; } else rot = '?';
      }
    }
    el.className = cls; el.textContent = rot;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.style.setProperty('--cor', cor);
    el.title = (p.t === 'ordem' ? 'Ordem' : p.t) + ' · ' + (NOMES[p.dono] || '');
  });
  camada.querySelectorAll('[data-id]').forEach((el) => { if (!vistos.has(el.dataset.id)) el.remove(); });
}

function podeMover(p) {
  if (p.t !== 'ordem') return true;
  return lugaresQuePosso().includes(p.dono) && (loja.modo !== 'local' || p.dono === meuLugar);
}
function iniciarArraste(ev) {
  const id = ev.currentTarget.dataset.id; const p = S.pecas[id]; if (!p || !podeMover(p)) return;
  ev.preventDefault(); const el = ev.currentTarget; el.setPointerCapture(ev.pointerId);
  const box = $('#mapa').getBoundingClientRect();
  arrastando = { id, el, dx: ev.clientX - box.left - p.x, dy: ev.clientY - box.top - p.y };
  el.classList.add('arrastando');
  const mover = (e) => { const b = $('#mapa').getBoundingClientRect(); el.style.left = (e.clientX - b.left - arrastando.dx) + 'px'; el.style.top = (e.clientY - b.top - arrastando.dy) + 'px'; };
  const soltar = async (e) => {
    el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', soltar); el.classList.remove('arrastando');
    const lixo = $('#reserva-zona').getBoundingClientRect();
    const dentro = e.clientX >= lixo.left && e.clientX <= lixo.right && e.clientY >= lixo.top && e.clientY <= lixo.bottom;
    const b = $('#mapa').getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(800, e.clientX - b.left - arrastando.dx)));
    const y = Math.round(Math.max(0, Math.min(520, e.clientY - b.top - arrastando.dy)));
    const pid = arrastando.id; arrastando = null;
    if (dentro) {
      const pp = S.pecas[pid];
      await mudar({ ['pecas.' + pid]: APAGAR }, quem() + ' devolveu à reserva: ' + rotulo(pp) + '.');
      if (pp && pp.t === 'ordem') await loja.atualizarPrivado(cod, uidDe(pp.dono), { ['ordens.' + pid]: APAGAR });
    } else await mudar({ ['pecas.' + pid + '.x']: x, ['pecas.' + pid + '.y']: y });
    renderMapa();
  };
  el.addEventListener('pointermove', mover); el.addEventListener('pointerup', soltar);
}
const rotulo = (p) => (!p ? 'peça' : p.t === 'ordem' ? 'ordem' : ({ heroi: 'herói', unidade: 'unidade', trabalhador: 'trabalhador', larva: 'Larva', guarda: 'Guarda de Coral', rebelde: 'Rebelde' })[p.t] + (p.dono && NOMES[p.dono] ? ' (' + NOMES[p.dono] + ')' : ''));

function nivel(xp) { return G.niveisHeroi.filter((n) => xp >= n).length; }

function renderPainel() {
  const pn = $('#painel');
  if (!meuLugar) {
    pn.innerHTML = `<h2>Escolha um lado</h2>` + LUGARES.map((l) => {
      const dono = S.lugares[l]; const livre = !dono;
      return `<div class="lado" style="--cor:${G.nacoes[l].cor}"><strong>${esc(NOMES[l])}</strong> ${livre ? '<span>livre</span>' : '<span>ocupado</span>'}
        <button class="btn" data-acao="sentar" data-l="${l}"${livre ? '' : ' data-forcar="1"'}>${livre ? 'Jogar com ' + esc(NOMES[l]) : 'Assumir este lado'}</button></div>`;
    }).join('') + `<p class="nota">“Assumir” serve para quando você reabre a mesa em outro navegador. O tipo das ordens já colocadas e a carta escolhida ficam no navegador antigo.</p>`;
    return;
  }
  const abas = [['tabuleiro', 'Tabuleiro'], ['mao', 'Cartas'], ['ordens', 'Ordens'], ['reserva', 'Peças'], ['adv', 'Adversário']];
  pn.innerHTML = `<div class="abas">${abas.map(([k, t]) => `<button class="aba${aba === k ? ' on' : ''}" data-acao="aba" data-a="${k}">${t}</button>`).join('')}</div><div id="aba-corpo"></div>`;
  const corpo = $('#aba-corpo');
  if (aba === 'tabuleiro') corpo.innerHTML = htmlTabuleiro(meuLugar, true);
  else if (aba === 'adv') corpo.innerHTML = LUGARES.filter((l) => l !== meuLugar).map((l) => htmlTabuleiro(l, false)).join('');
  else if (aba === 'mao') corpo.innerHTML = htmlMao();
  else if (aba === 'ordens') corpo.innerHTML = htmlOrdens();
  else corpo.innerHTML = htmlReserva();
}
function cont(lugar, campo, rotuloTxt, editavel, extra = '') {
  const v = (S.jog[lugar] || {})[campo] || 0;
  return `<div class="cont"><span>${rotuloTxt}</span>${editavel ? `<button class="btn mini" data-acao="soma" data-c="${campo}" data-d="-1" aria-label="menos">−</button>` : ''}<strong>${v}</strong>${editavel ? `<button class="btn mini" data-acao="soma" data-c="${campo}" data-d="1" aria-label="mais">+</button>` : ''}${extra}</div>`;
}
function htmlTabuleiro(l, ed) {
  const N = G.nacoes[l]; const j = S.jog[l] || {}; const marc = j.marc || {};
  const esvaz = G.secoes.filter((s) => s.marcadores.every((_, i) => marc[s.id + '_' + i])).length;
  return `<div class="nacao" style="--cor:${N.cor}"><h2>${esc(N.nome)} <small>${esc(N.papel)}</small></h2>
    <p class="hab">${esc(N.habilidade)}</p>
    <p class="hab"><strong>${esc(N.extra.nome)}:</strong> ${esc(N.extra.texto)} · <strong>Herói:</strong> ${esc(N.heroi)} · <strong>Terreno:</strong> ${esc(N.terreno.replace('agua', 'água'))}</p></div>
    <div class="conts">${cont(l, 'sup', 'Suprimentos', ed)}${cont(l, 'pv', 'Pontos', ed)}${cont(l, 'xp', 'Experiência', ed, ` <em>nível ${nivel(j.xp || 0)}</em>`)}</div>
    <p class="nota">Níveis do herói em 3, 6 e 10 de experiência. Seções esvaziadas: ${esvaz} (2 PV cada no fim).${j.ultima ? ' Última seção usada: <strong>' + esc((G.secoes.find((s) => s.id === j.ultima) || {}).nome || '') + '</strong>.' : ''}</p>
    ${G.secoes.map((s) => `<div class="secao${j.ultima === s.id ? ' ultima' : ''}"><div class="sec-topo"><strong>${esc(s.nome)}</strong>${ed ? `<button class="btn mini" data-acao="usar" data-s="${s.id}">Usar</button>` : ''}</div>
      <p>${esc(s.basico)}</p><div class="marcs">${s.marcadores.map((m, i) => { const tirado = marc[s.id + '_' + i];
        return `<button class="marc${tirado ? ' tirado' : ''}" ${ed ? `data-acao="marc" data-k="${s.id}_${i}"` : 'disabled'} title="${tirado ? 'Retirado' : 'No lugar'}"><b>${m.custo}</b> ${esc(m.efeito)}</button>`; }).join('')}</div></div>`).join('')}`;
}
function htmlMao() {
  const N = G.nacoes[meuLugar]; const mao = (P && P.mao) || { usadas: {}, escolhida: '' }; const b = S.batalha || {};
  const escolheuJa = b.ativa && b.escolheu && b.escolheu[meuLugar];
  return `<p class="nota">Só você vê esta mão. ${b.ativa ? (escolheuJa ? 'Você já escolheu a carta desta batalha.' : '<strong>Batalha em andamento:</strong> escolha uma carta.') : 'Inicie uma batalha embaixo do mapa para poder escolher.'}</p>
    <div class="cartas">${N.cartas.map((c) => { const usada = mao.usadas && mao.usadas[c.id]; const esc0 = mao.escolhida === c.id;
      return `<div class="carta${usada ? ' usada' : ''}${esc0 ? ' escolhida' : ''}" style="--cor:${N.cor}"><div class="cbanda"><span class="val">${c.valor}</span>${esc(c.nome)}</div><p>${esc(c.texto)}</p>
      ${usada ? '<button class="btn mini" data-acao="recuperar" data-c="' + c.id + '">Recuperar</button>' : (b.ativa && !escolheuJa && !b.revelar ? '<button class="btn mini" data-acao="escolher" data-c="' + c.id + '">Escolher</button>' : (esc0 ? '<span class="tag">escolhida</span>' : ''))}</div>`; }).join('')}</div>
    <p class="nota">Quem perde recupera 1 carta usada (botão Recuperar). Quando as 6 forem usadas, voltam todas sozinhas.</p>`;
}
function htmlOrdens() {
  const meus = (P && P.ordens) || {}; const noMapa = new Set(Object.keys(S.pecas || {}));
  const colocadas = {}; Object.entries(meus).forEach(([id, k]) => { if (noMapa.has(id)) colocadas[k] = id; });
  return `<p class="nota">Cada turno: coloque 1 ordem virada para baixo, a até 2 regiões das suas tropas, e arraste-a no mapa. Só você vê o tipo das suas até a revelação.</p>
    <div class="ordens">${G.ordens.map((o, k) => `<div class="ordem-linha"><span class="tok" style="--cor:${G.nacoes[meuLugar].cor}">${esc(o.curto)}</span> ${esc(o.tipo)}
      ${colocadas[k] ? '<span class="tag">no mapa</span>' : `<button class="btn mini" data-acao="colocar-ordem" data-k="${k}">Colocar</button>`}</div>`).join('')}</div>
    <div class="linha-btn"><button class="btn" data-acao="revelar-ordens"${S.ordensRevelar ? ' disabled' : ''}>Revelar todas as ordens</button>
    <button class="btn sec" data-acao="recolher-ordens">Recolher ordens do mapa</button></div>
    <p class="nota">Para tirar uma ordem do mapa, arraste-a até a área “Reserva” embaixo do mapa.</p>`;
}
function htmlReserva() {
  const N = G.nacoes[meuLugar];
  const tipos = [['unidade', 'Unidade'], ['trabalhador', 'Trabalhador'], [N.extra.tipo, N.extra.nome], ['heroi', 'Herói'], ['rebelde', 'Rebelde (neutro)']];
  return `<p class="nota">Peças novas aparecem na sua capital. Arraste-as no mapa. Para devolver uma peça, arraste até a área “Reserva” embaixo do mapa.</p>
    <div class="linha-btn">${tipos.map(([t, n]) => `<button class="btn" data-acao="nova" data-t="${t}">+ ${esc(n)}</button>`).join('')}</div>
    <h3>No mapa</h3><ul class="contagem">${LUGARES.concat('neutro').map((l) => { const ps = Object.values(S.pecas || {}).filter((p) => p.dono === l && p.t !== 'ordem');
      const c = {}; ps.forEach((p) => { c[p.t] = (c[p.t] || 0) + 1; }); return `<li><strong>${esc(NOMES[l])}:</strong> ${Object.entries(c).map(([t, n]) => n + ' ' + rotulo({ t }).split(' (')[0]).join(', ') || 'nada'}</li>`; }).join('')}</ul>
    <h3>Mesa</h3><div class="linha-btn"><button class="btn sec" data-acao="reiniciar">Recomeçar a partida</button></div>
    <p class="nota">Recomeçar volta tudo à montagem inicial, para os dois lados.</p>`;
}
function renderBatalha() {
  const b = S.batalha || {}; const el = $('#batalha');
  if (!b.ativa) {
    el.innerHTML = `<div class="bat-linha"><strong>Batalha</strong> <select id="bat-reg" aria-label="Região da batalha">${G.regioes.map((r) => `<option value="${r.id}">${r.id} · ${esc(r.nome)}</option>`).join('')}</select>
      <button class="btn" data-acao="bat-iniciar">Iniciar batalha</button></div><span class="nota">Lembrete: força = unidades + herói (2 + nível) + ordem + carta. Empate: quem já estava na região.</span>`;
    return;
  }
  const r = regiao(Number(b.regiao));
  const linhas = LUGARES.map((l) => {
    const N = G.nacoes[l]; const mostrou = b.mostrou && b.mostrou[l]; const c = mostrou && N.cartas.find((x) => x.id === mostrou);
    return `<div class="bat-lado" style="--cor:${N.cor}"><strong>${esc(N.nome)}</strong> ${c ? `<span class="val">${c.valor}</span> <strong>${esc(c.nome)}</strong> — ${esc(c.texto)}` : (b.escolheu && b.escolheu[l] ? 'escolheu ✓ (oculta)' : (S.lugares[l] ? 'escolhendo…' : 'sem jogador'))}</div>`;
  }).join('');
  el.innerHTML = `<div class="bat-topo"><strong>Batalha na região ${r.id} · ${esc(r.nome)}</strong>
    ${!b.revelar ? '<button class="btn mini" data-acao="bat-revelar">Revelar já</button>' : ''}
    <button class="btn mini sec" data-acao="bat-fim">Encerrar batalha (−1 Vida na região)</button><button class="btn mini sec" data-acao="bat-cancelar">Cancelar</button></div>${linhas}
    <p class="nota">Escolha a carta na aba Cartas. Contra os Rebeldes, use “Revelar já”.</p>`;
}
function renderLog() {
  const itens = Object.values(S.log || {}).sort((a, b) => b.t - a.t).slice(0, 14);
  $('#log').innerHTML = itens.map((i) => `<li><time>${new Date(i.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time> ${esc(i.m)}</li>`).join('') || '<li>Nada ainda.</li>';
}

// ---------- ações ----------
async function acao(a, d) {
  const j = meuLugar && S.jog[meuLugar];
  switch (a) {
    case 'aba': aba = d.a; renderPainel(); break;
    case 'sentar': await sentar(d.l, !!d.forcar); break;
    case 'trocar-lugar': await sentar(meuLugar === 'insetos' ? 'crustaceos' : 'insetos'); break;
    case 'vida': {
      const atual = S.vida['r' + d.r] ?? 0; const v = Number(d.v); const novo = atual === v ? v - 1 : v;
      await mudar({ ['vida.r' + d.r]: novo }, quem() + ': Vida da região ' + d.r + ' → ' + novo + '.'); break;
    }
    case 'soma': { const v = Math.max(0, (j[d.c] || 0) + Number(d.d)); const nomes = { sup: 'Suprimentos', pv: 'Pontos', xp: 'Experiência' };
      await mudar({ ['jog.' + meuLugar + '.' + d.c]: v }, quem() + ': ' + nomes[d.c] + ' ' + v + '.'); break; }
    case 'usar': {
      const s = G.secoes.find((x) => x.id === d.s); const patch = { ['jog.' + meuLugar + '.ultima']: d.s }; let msg = quem() + ' usou ' + s.nome + '.';
      if (j.ultima === d.s) { patch['jog.' + meuLugar + '.sup'] = Math.max(0, (j.sup || 0) - 1); msg += ' Repetiu a seção: −1 Suprimento.'; }
      await mudar(patch, msg); break;
    }
    case 'marc': { const v = !(j.marc || {})[d.k]; await mudar({ ['jog.' + meuLugar + '.marc.' + d.k]: v ? true : APAGAR }, quem() + (v ? ' retirou' : ' devolveu') + ' um marcador de ' + (G.secoes.find((s) => d.k.startsWith(s.id)) || {}).nome + '.'); break; }
    case 'nova': {
      const dono = d.t === 'rebelde' ? 'neutro' : meuLugar; const c = centro(G.nacoes[meuLugar].capital);
      await mudar({ ['pecas.' + d.t[0] + rnd()]: { t: d.t, dono, x: c.x + Math.round(Math.random() * 60 - 30), y: c.y + Math.round(Math.random() * 30 - 15) } }, quem() + ' colocou ' + rotulo({ t: d.t, dono }) + '.');
      break;
    }
    case 'colocar-ordem': {
      const id = 'o' + rnd() + rnd(); const c = centro(G.nacoes[meuLugar].capital);
      await loja.atualizarPrivado(cod, uidDe(meuLugar), { ['ordens.' + id]: Number(d.k) });
      await mudar({ ['pecas.' + id]: { t: 'ordem', dono: meuLugar, x: c.x, y: c.y - 46 } }, quem() + ' colocou uma ordem.');
      break;
    }
    case 'revelar-ordens': await mudar({ ordensRevelar: true }, quem() + ' pediu para revelar as ordens.'); break;
    case 'recolher-ordens': await recolherOrdens(quem() + ' recolheu as ordens do mapa.'); break;
    case 'escolher': {
      await loja.atualizarPrivado(cod, uidDe(meuLugar), { 'mao.escolhida': d.c });
      await mudar({ ['batalha.escolheu.' + meuLugar]: true }, quem() + ' escolheu a carta de combate.'); break;
    }
    case 'recuperar': await loja.atualizarPrivado(cod, uidDe(meuLugar), { ['mao.usadas.' + d.c]: APAGAR }); await mudar({}, quem() + ' recuperou 1 carta de combate.'); break;
    case 'bat-iniciar': { const r = $('#bat-reg').value; await mudar({ batalha: { ativa: true, regiao: r, escolheu: {}, revelar: false, mostrou: {} } }, 'Batalha na região ' + r + '.'); break; }
    case 'bat-revelar': await mudar({ 'batalha.revelar': true }, quem() + ' revelou as cartas.'); break;
    case 'bat-fim': {
      const r = S.batalha.regiao; const v = Math.max(0, (S.vida['r' + r] || 0) - 1);
      await mudar({ batalha: { ativa: false, regiao: '', escolheu: {}, revelar: false, mostrou: {} }, ['vida.r' + r]: v }, 'Batalha encerrada. Região ' + r + ' perde 1 de Vida (fica ' + v + ').'); break;
    }
    case 'bat-cancelar': {
      for (const l of lugaresQuePosso()) { const pv = await loja.lerPrivado(cod, uidDe(l)); if (pv && pv.mao && pv.mao.escolhida && !(S.batalha.mostrou || {})[l]) await loja.atualizarPrivado(cod, uidDe(l), { 'mao.escolhida': '' }); }
      await mudar({ batalha: { ativa: false, regiao: '', escolheu: {}, revelar: false, mostrou: {} } }, 'Batalha cancelada.'); break;
    }
    case 'fim-estacao': await fimEstacao(); break;
    case 'reiniciar': {
      const ini = estadoInicial(); ini.lugares = S.lugares; ini.log = {};
      await loja.criar(cod, ini);
      for (const l of lugaresQuePosso()) await loja.criarPrivado(cod, uidDe(l), privadoInicial());
      await mudar({}, quem() + ' recomeçou a partida. O outro lado deve recarregar a página.');
      break;
    }
    default: break;
  }
}
async function recolherOrdens(msg) {
  const patch = { ordensRevelar: false };
  Object.entries(S.pecas || {}).forEach(([id, p]) => { if (p.t === 'ordem') patch['pecas.' + id] = APAGAR; });
  await mudar(patch, msg);
  for (const l of lugaresQuePosso()) await loja.atualizarPrivado(cod, uidDe(l), { ordens: {} });
}
async function fimEstacao() {
  const e = S.estacao;
  if (e >= 3) { await mudar({}, 'Fim do jogo! Somem as fichas de conquista e 2 PV por seção esvaziada.'); return; }
  const est = G.estacoes[e]; const patch = {};
  const capAgora = G.vidaMaxPorEstacao[e]; const capProx = G.vidaMaxPorEstacao[e + 1];
  G.regioes.forEach((r) => {
    let v = S.vida['r' + r.id] ?? 0;
    if (est.recupera) v = Math.min(capAgora, v + 1);
    patch['vida.r' + r.id] = Math.min(v, capProx);
  });
  patch.estacao = e + 1;
  await mudar(patch, `Fim d${est.art} ${est.nome.toLowerCase()}${est.recupera ? ': +1 de Vida em cada região' : ''}. Começa ${G.estacoes[e + 1].art === 'a' ? 'a' : 'o'} ${G.estacoes[e + 1].nome.toLowerCase()} (Vida máx. ${capProx}). Lembrem de pontuar os pontos de interesse.`);
  await recolherOrdens(null);
}

// ---------- ligação ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-acao]'); if (!b || b.disabled) return;
  if (['criar-online', 'criar-local', 'entrar'].includes(b.dataset.acao)) return;
  acao(b.dataset.acao, b.dataset).catch((e) => { console.error(e); aviso('Erro: ' + (e.message || e)); });
});
$('#btn-criar').addEventListener('click', () => criar('online'));
$('#btn-local').addEventListener('click', () => criar('local'));
$('#btn-entrar').addEventListener('click', entrarCodigo);
$('#cod-entrar').addEventListener('keydown', (e) => { if (e.key === 'Enter') entrarCodigo(); });
$('#btn-copiar').addEventListener('click', () => { const u = location.origin + location.pathname + '?mesa=' + cod; navigator.clipboard && navigator.clipboard.writeText(u).then(() => aviso('Link copiado: ' + u), () => aviso(u)); });

const qs = new URLSearchParams(location.search);
if (qs.get('local')) { (async () => { if (await iniciarLoja('local')) { if (await loja.existe('LOCAL')) entrar('LOCAL'); else criar('local'); } })(); }
else if (qs.get('mesa')) { $('#cod-entrar').value = qs.get('mesa'); entrarCodigo(); }

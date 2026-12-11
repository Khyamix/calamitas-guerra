import { lojaLocal, lojaFirebase, APAGAR } from './store.js';

const G = window.GUERRA;
const LUGARES = Object.keys(G.nacoes);
const NOMES = Object.fromEntries(LUGARES.map((l) => [l, G.nacoes[l].nome]).concat([['neutro', 'Rebeldes']]));
const SLOTS = [[-42, -6], [-14, -6], [14, -6], [42, -6], [-42, 24], [-14, 24], [14, 24], [42, 24]];
const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = () => Math.random().toString(36).slice(2, 8);

let loja = null; let cod = null; let S = null; let P = null; let meuLugar = null;
let desligar = []; let desligarPriv = null; let arrastando = null; let aba = 'acoes';
let selColher = new Set();

// ---------- utilidades ----------
const regiao = (id) => G.regioes.find((r) => r.id === Number(id));
const centro = (id) => { const r = regiao(id); return { x: r.left + 98, y: r.top + 92 }; };
const uidDe = (lugar) => (loja.modo === 'local' ? 'local-' + lugar : loja.uid);
const lugaresQuePosso = () => (loja.modo === 'local' ? LUGARES : (meuLugar ? [meuLugar] : []));
const ocupados = () => LUGARES.filter((l) => S && S.lugares && S.lugares[l]);
const est = () => Math.min((S && S.estacao) || 0, 3);
const todosTipos = () => {
  const m = {}; G.comuns.forEach((u) => { m[u.tipo] = u; }); m[G.rebelde.tipo] = G.rebelde; m[G.chefe.tipo] = G.chefe;
  LUGARES.forEach((l) => G.nacoes[l].unidades.forEach((u) => { m[u.tipo] = u; })); return m;
};
const TIPOS = todosTipos();
const ehUnidade = (p) => !!TIPOS[p.t];
function regiaoDe(p) {
  let melhor = null; let dmin = 1e9;
  G.regioes.forEach((r) => { const c = centro(r.id); const d = Math.hypot(p.x - c.x, p.y - c.y); if (d < dmin) { dmin = d; melhor = r.id; } });
  return dmin < 110 ? melhor : null;
}
function unidadesEm(rid) { return Object.values(S.pecas || {}).filter((p) => ehUnidade(p) && regiaoDe(p) === Number(rid)); }
function donosEm(rid) { return [...new Set(unidadesEm(rid).map((p) => p.dono))]; }
function controladas(l) {
  return G.regioes.filter((r) => { const d = donosEm(r.id); return (d.length === 1 && d[0] === l) || (r.capital === l && d.every((x) => x === l)); }).map((r) => r.id);
}
const vidaR = (id) => (S.vida || {})['r' + id] ?? 0;
function pontos(l) {
  const j = S.jog[l] || {};
  return (j.reserva || 0) + controladas(l).filter((id) => !regiao(id).capital).reduce((s, id) => s + vidaR(id), 0);
}
const limiteDe = (l) => G.nacoes[l].limiteUnidades || G.limiteUnidadesPadrao;
const unidadesDe = (l) => Object.values(S.pecas || {}).filter((p) => ehUnidade(p) && p.dono === l).length;
const rebeldesEm = (rid) => unidadesEm(rid).filter((p) => p.dono === 'neutro');
function cabe(l, n) { if (unidadesDe(l) + n > limiteDe(l)) { aviso(NOMES[l] + ' já tem ' + unidadesDe(l) + ' unidades em campo (limite ' + limiteDe(l) + ').'); return false; } return true; }
const vidaMapa = () => G.regioes.filter((r) => !r.capital).reduce((s, r) => s + vidaR(r.id), 0);
const limiteMundo = () => G.limiteMundoPorJogador * Math.max(2, ocupados().length);

function estadoInicial() {
  const pecas = {}; const vida = {}; const usados = {};
  G.regioes.forEach((r) => { vida['r' + r.id] = r.vida; });
  const por = (t, dono, rid) => { const n = usados[rid] = (usados[rid] || 0) + 1; const c = centro(rid); const s = SLOTS[(n - 1) % SLOTS.length]; pecas[t.slice(0, 2) + rnd()] = { t, dono, x: c.x + s[0], y: c.y + s[1] }; };
  LUGARES.forEach((l) => G.inicio.forEach((t) => por(t, l, G.nacoes[l].capital)));
  const par = G.paresRebeldes[Math.floor(Math.random() * G.paresRebeldes.length)];
  par.forEach((rid) => { for (let i = 0; i < G.rebeldesIniciais; i++) por('rebelde', 'neutro', rid); });
  const jog = {}; LUGARES.forEach((l) => { jog[l] = { reserva: G.vidaInicialReserva, turnos: 0, usadas: {} }; });
  const sorteio = G.rebeldeCartas.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, G.rebeldesPorPartida);
  return { v: 4, criado: Date.now(), lugares: Object.fromEntries(LUGARES.map((l) => [l, ''])), estacao: 0, fim: false, vida, pecas, jog,
    rebeldes: { baralho: Object.fromEntries(sorteio.map((id, i) => ['k' + i, id])), usadas: {}, atacados: {} },
    batalha: { ativa: false }, log: {} };
}
const privadoInicial = () => ({ escolhida: '' });

async function mudar(patch, msg) {
  if (msg) {
    const t = Date.now(); patch['log.' + t + '_' + rnd()] = { t, m: msg };
    const chaves = Object.keys((S && S.log) || {}).sort();
    chaves.slice(0, Math.max(0, chaves.length - 60)).forEach((k) => { patch['log.' + k] = APAGAR; });
  }
  if (!Object.keys(patch).length) return;
  try { await loja.atualizar(cod, patch); } catch (e) { aviso('Não consegui salvar: ' + (e.message || e)); console.error(e); }
}
const quem = () => (meuLugar ? NOMES[meuLugar] : 'Espectador');
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = !t; if (t) setTimeout(() => { if (a.textContent === t) a.hidden = true; }, 6000); }

// ---------- entrada ----------
async function iniciarLoja(modo) {
  $('#lobby-status').textContent = modo === 'local' ? '' : 'Conectando…';
  try { loja = modo === 'local' ? lojaLocal() : await lojaFirebase(); $('#lobby-status').textContent = ''; return true; } catch (e) {
    console.error(e); $('#lobby-status').textContent = 'Não consegui conectar ao Firebase (' + (e.message || e) + '). Use "Testar sozinho" ou confira as regras do Firestore.'; return false;
  }
}
const novoCodigo = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
async function criar(modo) {
  if (!(await iniciarLoja(modo))) return;
  let c = modo === 'local' ? 'LOCAL4' : novoCodigo();
  if (modo !== 'local') { for (let i = 0; i < 5 && (await loja.existe(c)); i++) c = novoCodigo(); }
  await loja.criar(c, estadoInicial()); entrar(c);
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
  desligar.forEach((f) => f());
  desligar = [loja.ouvir(cod, (d) => {
    if (!d) { aviso('A mesa foi apagada ou não pôde ser lida.'); return; }
    if (d.v !== 4) { aviso('Esta mesa é de uma versão antiga do jogo. Crie uma mesa nova.'); return; }
    S = d; aoMudar();
  })];
  if (loja.modo === 'local') sentar(LUGARES[0]);
}
async function sentar(lugar, forcar) {
  if (!S) { setTimeout(() => sentar(lugar, forcar), 100); return; }
  if (loja.modo === 'local') loja.trocarUid('local-' + lugar);
  const uid = uidDe(lugar);
  if (loja.modo !== 'local' && S.lugares[lugar] && S.lugares[lugar] !== uid && !forcar) return;
  meuLugar = lugar; selColher = new Set();
  if (!(await loja.lerPrivado(cod, uid))) await loja.criarPrivado(cod, uid, privadoInicial());
  if (S.lugares[lugar] !== uid) await mudar({ ['lugares.' + lugar]: uid }, NOMES[lugar] + ' sentou à mesa.');
  if (desligarPriv) desligarPriv();
  desligarPriv = loja.ouvirPrivado(cod, uid, (d) => { P = d; render(); });
  render();
}

// ---------- reações automáticas (revelar cartas) ----------
let reagindo = false; let pendente = false;
async function aoMudar() {
  if (S && loja.modo !== 'local' && !meuLugar) { const l = LUGARES.find((x) => S.lugares[x] === loja.uid); if (l) { sentar(l); return; } }
  render();
  if (!S) return;
  if (reagindo) { pendente = true; return; }
  reagindo = true;
  try { await reagir(); } finally { reagindo = false; if (pendente) { pendente = false; aoMudar(); } }
}
const participantes = (b) => [b.atacante, b.defensor].filter((l) => l && l !== 'neutro');
async function reagir() {
  const b = S.batalha || {};
  if (b.ativa && !b.revelar) {
    const parts = participantes(b);
    if (parts.length && parts.every((l) => b.escolheu && b.escolheu[l])) await mudar({ 'batalha.revelar': true }, 'Cartas de combate reveladas.');
  }
  if (b.ativa && b.revelar && b.defensor === 'neutro' && !(b.mostrou && b.mostrou.neutro) && lugaresQuePosso().includes(b.atacante) && S.rebeldes) {
    const ids = Object.values(S.rebeldes.baralho || {}); let usadas = Object.assign({}, S.rebeldes.usadas);
    let livres = ids.filter((id) => !usadas[id]); if (!livres.length) { usadas = {}; livres = ids; }
    const id = livres[Math.floor(Math.random() * livres.length)]; usadas[id] = true;
    const todas = ids.every((x) => usadas[x]);
    const c = G.rebeldeCartas.find((x) => x.id === id);
    await mudar({ 'batalha.mostrou.neutro': id, 'rebeldes.usadas': todas ? {} : usadas }, 'Os Rebeldes viraram ' + c.nome + ' (' + c.valor + ').' + (todas ? ' O baralho dos Rebeldes foi embaralhado de novo.' : ''));
  }
  if (b.ativa && b.revelar) {
    for (const l of lugaresQuePosso()) {
      if (!participantes(b).includes(l) || (b.mostrou && b.mostrou[l])) continue;
      const pv = await loja.lerPrivado(cod, uidDe(l)); if (!pv || !pv.escolhida) continue;
      const id = pv.escolhida; const usadas = Object.assign({}, (S.jog[l] || {}).usadas, { [id]: true });
      const todas = G.nacoes[l].cartas.every((c) => usadas[c.id]);
      await loja.atualizarPrivado(cod, uidDe(l), { escolhida: '' });
      await mudar({ ['batalha.mostrou.' + l]: id, ['jog.' + l + '.usadas']: todas ? {} : usadas }, todas ? NOMES[l] + ' usou as 5 cartas: todas voltam para a mão.' : null);
    }
  }
}

// ---------- desenho ----------
function render() { if (!S) return; renderTopo(); renderMapa(); renderPainel(); renderBatalha(); renderLog(); }
function renderTopo() {
  const e = est(); const x = G.estacoes[e];
  $('#topo-info').innerHTML = `<strong>Mesa ${esc(cod)}</strong>${loja.modo === 'local' ? ' · teste local' : ''} · versão ${esc(G.versao)}`;
  $('#estacoes').innerHTML = G.estacoes.map((s, i) => `<div class="est${i === e ? ' atual' : ''}${i < e ? ' passada' : ''}"><strong>${esc(s.nome)} · ${esc(s.evento)}</strong><span>${esc(s.efeito)}</span></div>`).join('') +
    (S.fim ? '<span class="fim">Fim do jogo</span>' : `<button data-acao="fim-estacao" class="btn">${e >= 3 ? 'Encerrar o jogo' : 'Encerrar ' + esc(x.nome.toLowerCase())}</button>`);
  const vm = vidaMapa(); const lim = limiteMundo();
  $('#est-efeito').innerHTML = `<strong>Placar:</strong> ${LUGARES.map((l) => `<span style="color:${G.nacoes[l].cor};font-weight:700">${esc(NOMES[l])} ${pontos(l)}</span>`).join(' · ')}
    · <strong>Vida do mapa:</strong> ${vm} (o mundo morre com ${lim} ou menos) · <strong>Fim da estação:</strong> ${esc(x.fim)}`;
  $('#lugar').innerHTML = loja.modo === 'local'
    ? `Jogando como <strong style="color:${G.nacoes[meuLugar || LUGARES[0]].cor}">${esc(quem())}</strong> <button class="btn mini" data-acao="trocar-lugar">Trocar de lado</button>`
    : (meuLugar ? `Você joga com <strong style="color:${G.nacoes[meuLugar].cor}">${esc(quem())}</strong>` : 'Escolha um lado no painel');
}
const nomeTerreno = (t) => ({ agua: 'água', ruina: 'ruína' }[t] || t);
function renderMapa() {
  const mapa = $('#mapa');
  if (!mapa.dataset.pronto) {
    mapa.innerHTML = G.regioes.map((r) => `<div class="hex" data-r="${r.id}" style="left:${r.left}px;top:${r.top}px;background:${r.capital ? G.terrenos.capital : G.terrenos[r.terreno]};${r.capital ? 'color:#fff' : ''}">
      <div class="hn">${r.id}</div><div class="ht">${esc(r.nome)}</div>
      <div class="hv">${r.capital ? 'Capital · ' + esc(NOMES[r.capital]) : esc(nomeTerreno(r.terreno))}${G.terrenoDefensivo.includes(r.terreno) && !r.capital ? ' · +1 defesa' : ''}</div>
      <div class="vida" data-vida="${r.id}"></div></div>`).join('') + '<div id="pecas"></div>';
    mapa.dataset.pronto = '1';
  }
  G.regioes.forEach((r) => {
    const v = vidaR(r.id); const el = mapa.querySelector(`[data-vida="${r.id}"]`);
    if (r.capital) { el.innerHTML = '<span class="devast" style="color:#cfe8c0">rende 1</span>'; return; }
    el.innerHTML = [1, 2, 3].map((i) => `<button class="pt${i <= v ? ' cheio' : ''}" data-acao="vida" data-r="${r.id}" data-v="${i}" aria-label="Vida ${i} na região ${r.id}"></button>`).join('') + (v === 0 ? '<span class="devast">morta</span>' : '');
  });
  const camada = $('#pecas'); const vistos = new Set();
  Object.entries(S.pecas || {}).forEach(([id, p]) => {
    vistos.add(id);
    let el = camada.querySelector(`[data-id="${id}"]`);
    if (!el) { el = document.createElement('div'); el.dataset.id = id; el.addEventListener('pointerdown', iniciarArraste); camada.appendChild(el); }
    if (arrastando && arrastando.id === id) return;
    const u = TIPOS[p.t] || { rot: '•', nome: p.t, forca: 0 };
    const N = G.nacoes[p.dono];
    el.className = 'peca f' + (u.forca || 0) + (p.t === 'rebelde' ? ' rebelde' : '') + (G.comuns.some((c) => c.tipo === p.t) ? '' : ' exclusiva');
    el.textContent = u.rot;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.style.setProperty('--cor', N ? N.cor : '#6b6b6b');
    el.title = u.nome + ' (força ' + u.forca + ') · ' + (NOMES[p.dono] || '');
  });
  camada.querySelectorAll('[data-id]').forEach((el) => { if (!vistos.has(el.dataset.id)) el.remove(); });
}
function iniciarArraste(ev) {
  const id = ev.currentTarget.dataset.id; const p = S.pecas[id]; if (!p) return;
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
    if (dentro) { const pp = S.pecas[pid]; await mudar({ ['pecas.' + pid]: APAGAR }, quem() + ' tirou do mapa: ' + rotulo(pp) + '.'); }
    else await mudar({ ['pecas.' + pid + '.x']: x, ['pecas.' + pid + '.y']: y });
    renderMapa();
  };
  el.addEventListener('pointermove', mover); el.addEventListener('pointerup', soltar);
}
const rotulo = (p) => (!p ? 'peça' : (TIPOS[p.t] || { nome: p.t }).nome + (NOMES[p.dono] ? ' (' + NOMES[p.dono] + ')' : ''));

function renderPainel() {
  const pn = $('#painel');
  if (!meuLugar) {
    pn.innerHTML = '<h2>Escolha um lado</h2>' + LUGARES.map((l) => {
      const livre = !S.lugares[l];
      return `<div class="lado" style="--cor:${G.nacoes[l].cor}"><strong>${esc(NOMES[l])}</strong> <span>${livre ? 'livre' : 'ocupado'}</span>
        <button class="btn" data-acao="sentar" data-l="${l}"${livre ? '' : ' data-forcar="1"'}>${livre ? 'Jogar com ' + esc(NOMES[l]) : 'Assumir este lado'}</button></div>`;
    }).join('') + '<p class="nota">“Assumir” serve para quando você reabre a mesa em outro navegador.</p>';
    return;
  }
  const abas = [['acoes', 'Minha vez'], ['cartas', 'Cartas'], ['adv', 'Adversário']];
  pn.innerHTML = `<div class="abas">${abas.map(([k, t]) => `<button class="aba${aba === k ? ' on' : ''}" data-acao="aba" data-a="${k}">${t}</button>`).join('')}</div><div id="aba-corpo"></div>`;
  const corpo = $('#aba-corpo');
  if (aba === 'acoes') corpo.innerHTML = htmlAcoes();
  else if (aba === 'cartas') corpo.innerHTML = htmlCartas(meuLugar, true);
  else corpo.innerHTML = LUGARES.filter((l) => l !== meuLugar).map((l) => htmlNacao(l) + htmlCartas(l, false)).join('');
}
function htmlNacao(l) {
  const N = G.nacoes[l]; const j = S.jog[l] || {};
  return `<div class="nacao" style="--cor:${N.cor}"><h2>${esc(N.nome)} <small>${esc(N.papel)}</small></h2>
    <p class="hab"><strong>Traço —</strong> ${esc(N.traco)}</p>
    <p class="hab"><strong>Ação própria — ${esc(N.acao.nome)}:</strong> ${esc(N.acao.texto)}</p>
    <p class="hab">${N.unidades.map((u) => `<strong>${esc(u.nome)}</strong> (força ${u.forca}${u.custo ? ', custo ' + u.custo : ''}): ${esc(u.texto)}`).join('<br>')}</p>
    <p class="hab"><strong>Unidades em campo:</strong> ${unidadesDe(l)}/${limiteDe(l)} · <strong>Reserva:</strong> ${j.reserva || 0} Vida · <strong>Turnos nesta estação:</strong> ${j.turnos || 0}/${G.turnosPorEstacao} · <strong>Pontos:</strong> ${pontos(l)}</p></div>`;
}
function htmlAcoes() {
  const l = meuLugar; const N = G.nacoes[l]; const j = S.jog[l] || {}; const e = est();
  const minhas = controladas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0);
  [...selColher].forEach((id) => { if (!minhas.includes(id)) selColher.delete(id); });
  const max = G.regioesColher[e]; const temCapital = controladas(l).includes(N.capital);
  const ganho = [...selColher].reduce((s, id) => s + Math.min(N.colheita, vidaR(id)), 0) + (temCapital ? 1 : 0);
  return htmlNacao(l) + `
    <div class="conts"><div class="cont"><span>Reserva de Vida</span><button class="btn mini" data-acao="soma" data-c="reserva" data-d="-1" aria-label="menos">−</button><strong>${j.reserva || 0}</strong><button class="btn mini" data-acao="soma" data-c="reserva" data-d="1" aria-label="mais">+</button></div>
    <div class="cont"><span>Turnos</span><button class="btn mini" data-acao="soma" data-c="turnos" data-d="-1" aria-label="menos">−</button><strong>${j.turnos || 0}/${G.turnosPorEstacao}</strong><button class="btn mini" data-acao="soma" data-c="turnos" data-d="1" aria-label="mais">+</button></div></div>
    ${(j.turnos || 0) >= G.turnosPorEstacao ? '<p class="nota"><strong>Você já fez os 4 turnos desta estação.</strong></p>' : ''}
    <div class="secao"><div class="sec-topo"><strong>Colher</strong></div>
      <p>Escolha até ${max} regiões suas${N.colheita > 1 ? ' (Praga: 2 fichas de cada)' : ''}. A capital rende +1 sozinha.</p>
      <div class="marcs">${minhas.length ? minhas.map((id) => `<button class="marc${selColher.has(id) ? ' tirado sel' : ''}" data-acao="sel-colher" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)} · ${vidaR(id)} Vida</button>`).join('') : '<span class="nota">Nenhuma região sua com Vida fora da capital.</span>'}</div>
      <div class="linha-btn"><button class="btn" data-acao="colher">Colher (+${ganho} Vida)</button></div></div>
    <div class="secao"><div class="sec-topo"><strong>Recrutar</strong></div>
      <p>Cada compra paga o custo e põe a unidade na capital; arraste-a para uma região onde você tem unidades. Limite: 4 por região.</p>
      <div class="marcs">${G.comuns.concat(N.unidades).map((u) => u.custo ? `<button class="marc" data-acao="comprar" data-t="${u.tipo}"><b>${u.custo}</b> ${esc(u.nome)} (força ${u.forca})</button>` : '').join('')}
      ${e === 0 ? '<button class="marc" data-acao="gratis" data-t="recruta"><b>0</b> Recruta grátis (Ninhada)</button>' : ''}</div>
      <div class="linha-btn"><button class="btn" data-acao="fim-recrutar">Concluir Recrutar (conta o turno)</button></div></div>
    <div class="secao"><div class="sec-topo"><strong>Marchar</strong></div>
      <p>Arraste as unidades para a região de destino. Se houver inimigos, inicie a batalha embaixo do mapa.${e === 3 ? ' <strong>Inverno: marchar custa 1 Vida.</strong>' : ''}</p>
      <div class="linha-btn"><button class="btn" data-acao="marchar">Registrar Marcha${e === 3 ? ' (−1 Vida)' : ''}</button></div></div>
    <div class="secao propria"><div class="sec-topo"><strong>${esc(N.acao.nome)}</strong></div>
      <p>${esc(N.acao.texto)}</p>
      <div class="linha-btn"><button class="btn" data-acao="acao-nacao">Usar ${esc(N.acao.nome)} (−${N.acao.custo} Vida)</button>
      ${N.unidades.filter((u) => !u.custo).map((u) => `<button class="btn sec" data-acao="gratis" data-t="${u.tipo}">+ ${esc(u.nome)} (por efeito)</button>`).join('')}</div></div>`;
}
function htmlCartas(l, minhas) {
  const N = G.nacoes[l]; const usadas = (S.jog[l] || {}).usadas || {}; const b = S.batalha || {};
  const participa = b.ativa && participantes(b).includes(l); const escolheuJa = participa && b.escolheu && b.escolheu[l];
  const escolhida = minhas && P ? P.escolhida : '';
  return `${minhas ? `<p class="nota">Só você vê qual carta escolheu. ${participa ? (escolheuJa ? 'Você já escolheu a carta desta batalha.' : '<strong>Batalha em andamento:</strong> escolha uma carta.') : 'Quando houver batalha com você, escolha a carta aqui.'}</p>` : '<h3>Cartas</h3>'}
    <div class="cartas">${N.cartas.map((c) => { const usada = usadas[c.id]; const sel = escolhida === c.id;
      return `<div class="carta${usada ? ' usada' : ''}${sel ? ' escolhida' : ''}" style="--cor:${N.cor}"><div class="cbanda"><span class="val">${c.valor}</span>${esc(c.nome)}</div><p>${esc(c.texto)}</p>
      ${minhas ? (usada ? `<button class="btn mini" data-acao="recuperar" data-c="${c.id}">Recuperar</button>` : (participa && !escolheuJa && !b.revelar ? `<button class="btn mini" data-acao="escolher" data-c="${c.id}">Escolher</button>` : (sel ? '<span class="tag">escolhida</span>' : ''))) : (usada ? '<span class="tag">usada</span>' : '')}</div>`; }).join('')}</div>
    ${minhas ? '<p class="nota">Quem perde recupera 1 carta usada (Recuperar). Quando as 5 forem usadas, voltam todas sozinhas.</p>' : ''}`;
}
function bonus(b, lado) {
  const r = regiao(b.regiao); const e = est(); const itens = [];
  if (lado === b.defensor && G.terrenoDefensivo.includes(r.terreno)) itens.push(['terreno', 1]);
  if (lado === b.atacante && e === 1) itens.push(['Calor', 1]);
  const N = G.nacoes[lado];
  if (N && N.bonusDefesaAgua && lado === b.defensor && (r.terreno === 'agua' || r.capital === lado)) itens.push(['Carapaça', N.bonusDefesaAgua]);
  return itens;
}
function forcaBase(b, lado) { return unidadesEm(b.regiao).filter((p) => p.dono === lado).reduce((s, p) => s + (TIPOS[p.t].forca || 0), 0); }
function htmlRebeldes() {
  if (!S.rebeldes) return '';
  const ids = Object.values(S.rebeldes.baralho || {}); const us = S.rebeldes.usadas || {};
  return `<details class="reb"><summary><strong>Baralho dos Rebeldes nesta partida</strong> (${ids.filter((id) => !us[id]).length} de ${ids.length} por sair)</summary><ul>${ids.map((id) => { const c = G.rebeldeCartas.find((x) => x.id === id);
    return `<li class="${us[id] ? 'saiu' : ''}"><strong>${c.valor} · ${esc(c.nome)}</strong> — ${esc(c.texto)}${us[id] ? ' <em>(já saiu)</em>' : ''}</li>`; }).join('')}</ul></details>`;
}
function renderBatalha() {
  const b = S.batalha || {}; const el = $('#batalha');
  if (!b.ativa) {
    el.innerHTML = `<div class="bat-linha"><strong>Batalha</strong>
      <select id="bat-reg" aria-label="Região da batalha">${G.regioes.map((r) => `<option value="${r.id}">${r.id} · ${esc(r.nome)}</option>`).join('')}</select>
      <select id="bat-atk" aria-label="Quem ataca">${LUGARES.map((l) => `<option value="${l}"${l === meuLugar ? ' selected' : ''}>${esc(NOMES[l])} ataca</option>`).join('')}</select>
      <button class="btn" data-acao="bat-iniciar">Iniciar batalha</button></div>
      <span class="nota">Força = unidades + carta + bônus (floresta e cidade: +1 para quem defende; verão: +1 para quem ataca). Empate: vence quem defende.</span>` + htmlRebeldes();
    return;
  }
  const r = regiao(b.regiao); const lados = [b.atacante, b.defensor];
  const linhas = lados.map((l) => {
    const base = forcaBase(b, l); const bon = bonus(b, l); const somaB = bon.reduce((s, x) => s + x[1], 0);
    const N = G.nacoes[l]; const mostrou = b.mostrou && b.mostrou[l]; const c = mostrou && (N ? N.cartas : G.rebeldeCartas).find((x) => x.id === mostrou);
    const total = base + somaB + (c ? c.valor : 0);
    const cartaTxt = c ? `<span class="val">${c.valor}</span> <strong>${esc(c.nome)}</strong> — ${esc(c.texto)}` : l === 'neutro' ? (b.revelar ? 'virando…' : 'carta aleatória do baralho dos Rebeldes') : (c ? `<span class="val">${c.valor}</span> <strong>${esc(c.nome)}</strong> — ${esc(c.texto)}` : (b.escolheu && b.escolheu[l] ? 'escolheu (oculta)' : (S.lugares[l] ? 'escolhendo…' : 'sem jogador')));
    return `<div class="bat-lado" style="--cor:${N ? N.cor : '#6b6b6b'}"><strong>${esc(NOMES[l])} ${l === b.atacante ? '(ataca)' : '(defende)'}</strong> · unidades ${base}${bon.map((x) => ` + ${x[1]} ${x[0]}`).join('')} · carta: ${cartaTxt}${b.revelar ? ` · <strong>total ${total}</strong>` : ''}</div>`;
  }).join('');
  el.innerHTML = `<div class="bat-topo"><strong>Batalha na região ${r.id} · ${esc(r.nome)}</strong>
    ${!b.revelar ? '<button class="btn mini" data-acao="bat-revelar">Revelar já</button>' : ''}
    <button class="btn mini" data-acao="bat-fim" data-v="atk">Atacante venceu</button>
    <button class="btn mini" data-acao="bat-fim" data-v="def">Defensor venceu</button>
    <button class="btn mini sec" data-acao="bat-cancelar">Cancelar</button></div>${linhas}
    <p class="nota">O total não inclui os efeitos das cartas: somem à mão. Ao decidir o vencedor, a mesa tira 1 de Vida da região e paga: vencedor +${G.vitoriaBanco} do banco; atacante vencedor pega ${G.pilhagemAtacante} da reserva do perdedor; defensor vencedor pega ${G.pilhagemDefensor} do atacante. Contra Rebeldes: vencer dá ${G.saqueRebelde}, perder custa ${G.perdaRebelde}. Quem perde tira 1 unidade e recua o resto.</p>` + htmlRebeldes();
}
function renderLog() {
  const itens = Object.values(S.log || {}).sort((a, b) => b.t - a.t).slice(0, 16);
  $('#log').innerHTML = itens.map((i) => `<li><time>${new Date(i.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time> ${esc(i.m)}</li>`).join('') || '<li>Nada ainda.</li>';
}

// ---------- ações ----------
const fimDeTurno = (patch, l) => { patch['jog.' + l + '.turnos'] = ((S.jog[l] || {}).turnos || 0) + 1; return patch; };
function spawn(patch, t, dono, rid, n = 1) {
  const c = centro(rid);
  for (let i = 0; i < n; i++) patch['pecas.' + t.slice(0, 2) + rnd()] = { t, dono, x: c.x + Math.round(Math.random() * 60 - 30), y: c.y + Math.round(Math.random() * 30 - 15) };
}
async function acao(a, d) {
  const l = meuLugar; const j = l && S.jog[l]; const N = l && G.nacoes[l];
  switch (a) {
    case 'aba': aba = d.a; renderPainel(); break;
    case 'sentar': await sentar(d.l, !!d.forcar); break;
    case 'trocar-lugar': await sentar(LUGARES[(LUGARES.indexOf(meuLugar) + 1) % LUGARES.length]); break;
    case 'vida': { const atual = vidaR(d.r); const v = Number(d.v); const novo = atual === v ? v - 1 : v; await mudar({ ['vida.r' + d.r]: novo }, quem() + ': Vida da região ' + d.r + ' → ' + novo + (novo === 0 ? ' (morreu)' : '') + '.'); break; }
    case 'soma': { const v = Math.max(0, (j[d.c] || 0) + Number(d.d)); await mudar({ ['jog.' + l + '.' + d.c]: v }, quem() + ': ' + (d.c === 'reserva' ? 'reserva de Vida' : 'turnos') + ' → ' + v + '.'); break; }
    case 'sel-colher': { const id = Number(d.r); const max = G.regioesColher[est()]; if (selColher.has(id)) selColher.delete(id); else if (selColher.size < max) selColher.add(id); else aviso('No máximo ' + max + ' regiões nesta estação.'); renderPainel(); break; }
    case 'colher': {
      const patch = {}; let ganho = 0; const partes = [];
      [...selColher].forEach((id) => { const v = vidaR(id); const tira = Math.min(N.colheita, v); ganho += tira; patch['vida.r' + id] = v - tira; partes.push(id + (v - tira === 0 ? ' (morreu)' : '')); });
      if (controladas(l).includes(N.capital)) { ganho += 1; partes.push('capital'); }
      patch['jog.' + l + '.reserva'] = (j.reserva || 0) + ganho; fimDeTurno(patch, l); selColher = new Set();
      await mudar(patch, quem() + ' colheu ' + ganho + ' de Vida (' + (partes.join(', ') || 'nada') + ').'); break;
    }
    case 'comprar': {
      const u = G.comuns.concat(N.unidades).find((x) => x.tipo === d.t);
      if ((j.reserva || 0) < u.custo) { aviso('Vida insuficiente para ' + u.nome + '.'); break; }
      if (!cabe(l, 1)) break;
      const patch = { ['jog.' + l + '.reserva']: j.reserva - u.custo }; spawn(patch, u.tipo, l, N.capital);
      await mudar(patch, quem() + ' recrutou ' + u.nome + ' (−' + u.custo + ' Vida).'); break;
    }
    case 'gratis': { if (!cabe(l, 1)) break; const patch = {}; spawn(patch, d.t, l, N.capital); await mudar(patch, quem() + ' colocou ' + TIPOS[d.t].nome + ' (sem custo).'); break; }
    case 'fim-recrutar': await mudar(fimDeTurno({}, l), quem() + ' concluiu Recrutar.'); break;
    case 'marchar': {
      const patch = fimDeTurno({}, l); let msg = quem() + ' marchou.';
      if (est() === 3) { if ((j.reserva || 0) < 1) { aviso('No inverno, marchar custa 1 Vida.'); break; } patch['jog.' + l + '.reserva'] = j.reserva - 1; msg += ' Escassez: −1 Vida.'; }
      await mudar(patch, msg); break;
    }
    case 'acao-nacao': {
      if ((j.reserva || 0) < N.acao.custo) { aviso('Vida insuficiente para ' + N.acao.nome + '.'); break; }
      if (N.acao.nome === 'Enxamear' && !cabe(l, 2)) break;
      const patch = fimDeTurno({ ['jog.' + l + '.reserva']: j.reserva - N.acao.custo }, l);
      if (N.acao.nome === 'Enxamear') spawn(patch, 'larva', l, N.capital, 2);
      if (N.acao.nome === 'Muda') spawn(patch, 'guarda', l, N.capital, 1);
      await mudar(patch, quem() + ' usou ' + N.acao.nome + ' (−' + N.acao.custo + ' Vida). Arraste as peças novas para o lugar certo e ajuste a Vida da região, se for o caso.'); break;
    }
    case 'escolher': await loja.atualizarPrivado(cod, uidDe(l), { escolhida: d.c }); await mudar({ ['batalha.escolheu.' + l]: true }, quem() + ' escolheu a carta de combate.'); break;
    case 'recuperar': await mudar({ ['jog.' + l + '.usadas.' + d.c]: APAGAR }, quem() + ' recuperou ' + G.nacoes[l].cartas.find((c) => c.id === d.c).nome + '.'); break;
    case 'bat-iniciar': {
      const rid = Number($('#bat-reg').value); const atk = $('#bat-atk').value;
      const outros = donosEm(rid).filter((x) => x !== atk); const def = outros[0] || (regiao(rid).capital && regiao(rid).capital !== atk ? regiao(rid).capital : '');
      if (!def) { aviso('Não há defensor nessa região. Arraste primeiro as unidades do atacante para lá.'); break; }
      const nb = { ativa: true, regiao: rid, atacante: atk, defensor: def, escolheu: {}, revelar: false, mostrou: {} };
      const pb = { batalha: nb }; if (def === 'neutro') pb['rebeldes.atacados.r' + rid] = true;
      await mudar(pb, NOMES[atk] + ' ataca ' + NOMES[def] + ' na região ' + rid + '.'); break;
    }
    case 'bat-revelar': await mudar({ 'batalha.revelar': true }, quem() + ' revelou as cartas.'); break;
    case 'bat-fim': {
      const b = S.batalha; const venceu = d.v === 'atk' ? b.atacante : b.defensor; const perdeu = d.v === 'atk' ? b.defensor : b.atacante;
      const capital = !!regiao(b.regiao).capital; const v = Math.max(0, vidaR(b.regiao) - 1);
      const patch = { batalha: { ativa: false }, ['vida.r' + b.regiao]: capital ? vidaR(b.regiao) : v };
      const res = (l) => ((S.jog[l] || {}).reserva || 0);
      const delta = {}; const add = (l, n) => { if (G.nacoes[l]) delta[l] = (delta[l] || 0) + n; };
      let msg = NOMES[venceu] + ' venceu a batalha na região ' + b.regiao + '.' + (capital ? '' : ' A região fica com ' + v + ' de Vida' + (v === 0 ? ' e morre' : '') + '.');
      if (b.defensor === 'neutro') {
        const saque = rebeldesEm(b.regiao).some((p) => p.t === 'chefe') ? G.saqueChefe : G.saqueRebelde;
        if (d.v === 'atk') { add(b.atacante, saque); msg += ' Saque do acampamento: +' + saque + ' Vida para ' + NOMES[b.atacante] + ' (ajuste à mão se a carta dos Rebeldes mudar isso).'; }
        else { const p = Math.min(G.perdaRebelde, res(b.atacante)); add(b.atacante, -p); msg += ' ' + NOMES[b.atacante] + ' perde ' + p + ' Vida para os Rebeldes.'; }
      } else {
        add(venceu, G.vitoriaBanco); msg += ' Vitória: +' + G.vitoriaBanco + ' Vida do banco.';
        const quanto = Math.min(d.v === 'atk' ? G.pilhagemAtacante : G.pilhagemDefensor, res(perdeu));
        if (quanto > 0) { add(perdeu, -quanto); add(venceu, quanto); msg += ' Pilhagem: ' + quanto + ' Vida de ' + NOMES[perdeu] + ' para ' + NOMES[venceu] + '.'; }
      }
      Object.entries(delta).forEach(([l, n]) => { patch['jog.' + l + '.reserva'] = Math.max(0, res(l) + n); });
      if (G.nacoes[perdeu]) msg += ' ' + NOMES[perdeu] + ' tira 1 unidade, recua o resto e recupera 1 carta.';
      else msg += ' Os Rebeldes saem da região (arraste-os para a Reserva).';
      await mudar(patch, msg); break;
    }
    case 'bat-cancelar': {
      for (const x of lugaresQuePosso()) { const pv = await loja.lerPrivado(cod, uidDe(x)); if (pv && pv.escolhida) await loja.atualizarPrivado(cod, uidDe(x), { escolhida: '' }); }
      await mudar({ batalha: { ativa: false } }, 'Batalha cancelada.'); break;
    }
    case 'fim-estacao': await fimEstacao(); break;
    default: break;
  }
}
async function fimEstacao() {
  const e = S.estacao; const x = G.estacoes[e]; const patch = {};
  if (x.recupera) G.regioes.forEach((r) => { if (!r.capital) { const v = vidaR(r.id); if (v > 0) patch['vida.r' + r.id] = Math.min(3, v + 1); } });
  LUGARES.forEach((l) => { patch['jog.' + l + '.turnos'] = 0; });
  const notas = [];
  if (e < 3 && S.rebeldes) {
    const atac = (S.rebeldes || {}).atacados || {};
    G.regioes.forEach((r) => {
      const rb = rebeldesEm(r.id); if (!rb.length || atac['r' + r.id]) return;
      const comuns = rb.filter((p) => p.t === 'rebelde').length; const temChefe = rb.some((p) => p.t === 'chefe');
      if (comuns < G.rebeldesMax) { spawn(patch, 'rebelde', 'neutro', r.id); notas.push('o acampamento da região ' + r.id + ' cresceu'); }
      else if (!temChefe && rb.length < 4) { spawn(patch, 'chefe', 'neutro', r.id); notas.push('um Chefe Rebelde chegou à região ' + r.id); }
    });
    const livres = G.regioes.filter((r) => !r.capital && (patch['vida.r' + r.id] ?? vidaR(r.id)) > 0 && !unidadesEm(r.id).length);
    if (livres.length) {
      const maxV = Math.max(...livres.map((r) => patch['vida.r' + r.id] ?? vidaR(r.id)));
      const top = livres.filter((r) => (patch['vida.r' + r.id] ?? vidaR(r.id)) === maxV); const alvo = top[Math.floor(Math.random() * top.length)];
      spawn(patch, 'rebelde', 'neutro', alvo.id, G.novoAcampamento); notas.push('surgiu um acampamento na região ' + alvo.id);
    }
    patch['rebeldes.atacados'] = {};
  }
  let vm = G.regioes.filter((r) => !r.capital).reduce((s, r) => s + (patch['vida.r' + r.id] ?? vidaR(r.id)), 0);
  const morreu = vm <= limiteMundo();
  const acabou = e >= 3 || morreu;
  if (!acabou) patch.estacao = e + 1; else patch.fim = true;
  let msg = `Fim d${x.art} ${x.nome.toLowerCase()}${x.recupera ? ': +1 de Vida em cada região viva' : ''}.`;
  if (acabou) {
    S = Object.assign({}, S, { vida: Object.assign({}, S.vida, Object.fromEntries(Object.entries(patch).filter(([k]) => k.startsWith('vida.')).map(([k, v]) => [k.slice(5), v]))) });
    msg += (morreu && e < 3 ? ' O mundo morreu (Vida do mapa ' + vm + ').' : '') + ' Fim do jogo! ' + LUGARES.map((l) => NOMES[l] + ' ' + pontos(l)).join(' · ') + '.';
  } else msg += (notas.length ? ' Rebeldes: ' + notas.join('; ') + '.' : '') + ' Começa ' + (G.estacoes[e + 1].art === 'a' ? 'a ' : 'o ') + G.estacoes[e + 1].nome.toLowerCase() + ' (' + G.estacoes[e + 1].evento + ': ' + G.estacoes[e + 1].efeito + ')';
  await mudar(patch, msg);
}

// ---------- ligação ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-acao]'); if (!b || b.disabled) return;
  acao(b.dataset.acao, b.dataset).catch((e) => { console.error(e); aviso('Erro: ' + (e.message || e)); });
});
$('#btn-criar').addEventListener('click', () => criar('online'));
$('#btn-local').addEventListener('click', () => criar('local'));
$('#btn-entrar').addEventListener('click', entrarCodigo);
$('#cod-entrar').addEventListener('keydown', (e) => { if (e.key === 'Enter') entrarCodigo(); });
$('#btn-copiar').addEventListener('click', () => { const u = location.origin + location.pathname + '?mesa=' + cod; navigator.clipboard && navigator.clipboard.writeText(u).then(() => aviso('Link copiado: ' + u), () => aviso(u)); });

const qs = new URLSearchParams(location.search);
if (qs.get('local')) { (async () => { if (await iniciarLoja('local')) { if (await loja.existe('LOCAL4')) entrar('LOCAL4'); else criar('local'); } })(); }
else if (qs.get('mesa')) { $('#cod-entrar').value = qs.get('mesa'); entrarCodigo(); }

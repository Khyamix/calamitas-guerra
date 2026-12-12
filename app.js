import { lojaLocal, lojaFirebase, APAGAR } from './store.js';
import { gerarMapa, geometria } from './mapa.js?v=24';
import { ficha, folha, icone, glifo, ESTACAO, fundoTerreno, fundoCapital, arteCarta, marcaTeia } from './arte.js?v=24';

const G = window.GUERRA;
const TODAS = Object.keys(G.nacoes);
let LUGARES = TODAS.slice(0, 2);
const NOMES = Object.fromEntries(TODAS.map((l) => [l, G.nacoes[l].nome]).concat([['neutro', 'Rebeldes']]));
const SLOTS = [[-48, -4], [-16, -4], [16, -4], [48, -4], [-48, 30], [-16, 30], [16, 30], [48, 30]];
const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = () => Math.random().toString(36).slice(2, 8);

let batSel = { r: 0, atk: '' }; let livre = false;
const jaMoveu = (l) => Object.keys(S.marcha || {}).some((id) => S.pecas[id] && S.pecas[id].dono === l);
let loja = null; let cod = null; let S = null; let P = null; let meuLugar = null;
let desligar = []; let desligarPriv = null; let arrastando = null; let aba = 'minhas';
let selColher = new Set();

// ---------- utilidades ----------
const REG = () => (S && S.mapa ? S.mapa.regioes : []);
const regiao = (id) => REG().find((r) => r.id === Number(id));
const centroR = (r) => ({ x: r.left + 98, y: r.top + 92 });
const centro = (id) => centroR(regiao(id));
const capitalDe = (l) => (REG().find((r) => r.capital === l) || {}).id;
let vizCache = { chave: '', viz: {} };
function vizinhos(id) { const k = cod + ':' + (S && S.criado); if (vizCache.chave !== k) vizCache = { chave: k, viz: geometria(G.mapa, REG()).viz }; return vizCache.viz[id] || []; }
const uidDe = (lugar) => (loja.modo === 'local' ? 'local-' + lugar : loja.uid);
const lugaresQuePosso = () => (loja.modo === 'local' ? LUGARES : (meuLugar ? [meuLugar] : []));
const ocupados = () => LUGARES.filter((l) => S && S.lugares && S.lugares[l]);
const turnosEst = () => G.turnosPorEstacao[Math.min((S && S.estacao) || 0, 3)];
const est = () => Math.min((S && S.estacao) || 0, 3);
const todosTipos = () => {
  const m = {}; G.comuns.forEach((u) => { m[u.tipo] = u; }); m[G.rebelde.tipo] = G.rebelde; m[G.chefe.tipo] = G.chefe;
  TODAS.forEach((l) => G.nacoes[l].unidades.forEach((u) => { m[u.tipo] = u; })); return m;
};
const TIPOS = todosTipos();
const ehUnidade = (p) => !!TIPOS[p.t];
function regiaoDe(p) {
  let melhor = null; let dmin = 1e9;
  REG().forEach((r) => { const c = centro(r.id); const d = Math.hypot(p.x - c.x, p.y - c.y); if (d < dmin) { dmin = d; melhor = r.id; } });
  return dmin < 110 ? melhor : null;
}
function unidadesEm(rid) { return Object.values(S.pecas || {}).filter((p) => ehUnidade(p) && regiaoDe(p) === Number(rid)); }
function pecasEm(rid) { return Object.entries(S.pecas || {}).filter(([, p]) => ehUnidade(p) && regiaoDe(p) === Number(rid)); }
const tem = (l, id) => !!(S && S.jog && S.jog[l] && (S.jog[l].adapt || {})[id]);
const forcaDe = (p) => (p.mole ? (tem(p.dono, 'exoesqueleto') ? 1 : 0) : ((TIPOS[p.t] || {}).forca || 0));
function donosEm(rid) { return [...new Set(unidadesEm(rid).map((p) => p.dono))]; }
function controladas(l) {
  return REG().filter((r) => { const d = donosEm(r.id); return (d.length === 1 && d[0] === l) || (r.capital === l && d.every((x) => x === l)); }).map((r) => r.id);
}
const vidaR = (id) => (S.vida || {})['r' + id] ?? 0;
// domínio: a região continua de quem a dominou, mesmo sem unidades, até ser tomada numa batalha
const dono = (rid) => { const r = regiao(rid); return r && r.capital ? r.capital : ((S.dominio || {})['r' + rid] || ''); };
const dominadas = (l) => REG().filter((r) => dono(r.id) === l).map((r) => r.id);
const inimigosEm = (rid, l) => unidadesEm(rid).filter((p) => p.dono !== l);
// capital ocupada: há unidades de outra nação dentro dela
let recrutaEm = 0;
// onde as unidades novas nascem: na capital; se ela estiver ocupada, numa vizinha dominada e sem inimigos
const portas = (l) => { const c = capitalDe(l); return c ? vizinhos(c).filter((id) => dono(id) === l && !inimigosEm(id, l).length) : []; };
const ondeNasce = (l) => { if (!capitalOcupada(l)) return capitalDe(l); const ps = portas(l); return ps.includes(recrutaEm) ? recrutaEm : (ps[0] || 0); };
// limite por região: 4, ou 6 na própria capital
const limiteRegiao = (rid, l) => (regiao(rid) && regiao(rid).capital === l ? G.limiteCapital : G.limiteRegiao);
const minhasEm = (rid, l) => unidadesEm(rid).filter((p) => p.dono === l).length;
function cabeEm(rid, l, n) { const lim = limiteRegiao(rid, l); if (minhasEm(rid, l) + n <= lim) return true; aviso('A região ' + rid + ' já tem ' + minhasEm(rid, l) + ' unidades de ' + NOMES[l] + ' (limite ' + lim + (lim === G.limiteCapital ? ' na capital' : '') + '). Tire alguém de lá antes.'); return false; }
const capitalOcupada = (l) => { const c = capitalDe(l); return !!c && unidadesEm(c).some((p) => p.dono !== l && G.nacoes[p.dono]); };
function tributoPrevisto(l) {
  if (capitalOcupada(l)) return 0;
  const n = dominadas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0 && !(S.colhidas || {})['r' + id] && !inimigosEm(id, l).length).length;
  return Math.min(n, G.tetoTributo);
}
const teiaDe = (rid) => (S.teias || {})['r' + rid] || '';
const maxTeias = (l) => (G.nacoes[l].teias || 0) + (tem(l, 'teiagrossa') ? 2 : 0);
const teiasDe = (l) => Object.values(S.teias || {}).filter((x) => x === l).length;
// onde as Tecelãs de l armam teia ao concluir a marcha (respeitando o máximo)
function tecelasArmam(l) {
  let nt = teiasDe(l); const out = [];
  Object.values(S.pecas || {}).forEach((p) => { if (p.dono !== l || p.t !== 'tecela') return; const rr = regiaoDe(p);
    if (rr && !teiaDe(rr) && !out.includes(rr) && !inimigosEm(rr, l).length && nt < maxTeias(l)) { out.push(rr); nt++; } });
  return out;
}
const teiaPerto = (rid, l) => teiaDe(rid) === l || vizinhos(rid).some((v) => teiaDe(v) === l);
// flanco: +1 se as unidades de quem ataca vieram de 2 regiões diferentes, +2 se de 3 ou mais
function flanco(rid, l) {
  const origens = new Set(pecasEm(rid).filter(([, p]) => p.dono === l).map(([id]) => (S.marcha || {})[id] ?? Number(rid)));
  return Math.min(G.flancoMax, Math.max(0, origens.size - 1));
}
function apoio(rid, l) { return Math.min(G.apoioMax, vizinhos(rid).filter((id) => dono(id) === l).length); }
function pontos(l) {
  const j = S.jog[l] || {};
  return (j.reserva || 0) + dominadas(l).filter((id) => !regiao(id).capital).reduce((s, id) => s + vidaR(id), 0);
}
const limiteDe = (l) => G.nacoes[l].limiteUnidades || G.limiteUnidadesPadrao;
const unidadesDe = (l) => Object.values(S.pecas || {}).filter((p) => ehUnidade(p) && p.dono === l).length;
const rebeldesEm = (rid) => unidadesEm(rid).filter((p) => p.dono === 'neutro');
function cabe(l, n) { if (unidadesDe(l) + n > limiteDe(l)) { aviso(NOMES[l] + ' já tem ' + unidadesDe(l) + ' unidades em campo (limite ' + limiteDe(l) + ').'); return false; } return true; }
const vidaMapa = () => REG().filter((r) => !r.capital).reduce((s, r) => s + vidaR(r.id), 0);
const limiteMundo = () => Math.round(G.mundoFracao * (S.mapa.vidaInicial || 20));

function estadoInicial(escolhidas) {
  LUGARES = TODAS.filter((l) => (escolhidas || TODAS.slice(0, 2)).includes(l));
  const mapa = gerarMapa(G, LUGARES); const pecas = {}; const vida = {}; const usados = {};
  mapa.regioes.forEach((r) => { vida['r' + r.id] = r.vida; });
  const por = (t, dono, rid) => { const n = usados[rid] = (usados[rid] || 0) + 1; const c = centroR(mapa.regioes.find((r) => r.id === rid)); const s = SLOTS[(n - 1) % SLOTS.length]; pecas[t.slice(0, 2) + rnd()] = { t, dono, x: c.x + s[0], y: c.y + s[1] }; };
  LUGARES.forEach((l) => G.inicio.forEach((t) => por(t, l, mapa.regioes.find((r) => r.capital === l).id)));
  mapa.rebeldes.forEach((rid) => { for (let i = 0; i < G.rebeldesIniciais; i++) por('rebelde', 'neutro', rid); });
  const jog = {}; LUGARES.forEach((l) => { jog[l] = { reserva: G.vidaInicialReserva, turnos: 0, usadas: {} }; });
  const sorteio = G.rebeldeCartas.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, G.rebeldesPorPartida);
  return { v: 8, criado: Date.now(), dominio: {}, colhidas: {}, teias: {}, pegos: {}, lugares: Object.fromEntries(LUGARES.map((l) => [l, ''])), estacao: 0, fim: false, vida, pecas, jog,
    mapa: { regioes: mapa.regioes, largura: mapa.largura, altura: mapa.altura, vidaInicial: mapa.regioes.filter((r) => !r.capital).reduce((s, r) => s + r.vida, 0) }, marcha: {},
    rebeldes: { baralho: Object.fromEntries(sorteio.map((id, i) => ['k' + i, id])), usadas: {}, atacados: {} },
    batalha: { ativa: false }, log: {} };
}
const privadoInicial = () => ({ escolhida: '' });

async function mudar(patch, msg) {
  if (patch.__renda) { msg = (msg || '') + ' Capital: +' + patch.__renda + ' Vida.'; } delete patch.__renda;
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
  let c = modo === 'local' ? 'LOCAL8' : novoCodigo();
  if (modo !== 'local') { for (let i = 0; i < 5 && (await loja.existe(c)); i++) c = novoCodigo(); }
  const esc2 = [...document.querySelectorAll('#lobby-nacoes input:checked')].map((x) => x.value);
  if (esc2.length < 2 || esc2.length > 4) { $('#lobby-status').textContent = 'Escolha de 2 a 4 nações.'; return; }
  await loja.criar(c, estadoInicial(esc2)); entrar(c);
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
    if (d.v !== 8) { aviso('Esta mesa é de uma versão antiga do jogo. Crie uma mesa nova.'); return; }
    LUGARES = TODAS.filter((l) => l in (d.lugares || {}));
    S = d; aoMudar();
  })];
  if (loja.modo === 'local') sentar(null);
}
async function sentar(lugar, forcar) {
  if (!S) { setTimeout(() => sentar(lugar, forcar), 100); return; }
  if (!lugar) lugar = LUGARES[0];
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
  const lim = {};
  Object.entries(S.invasao || {}).forEach(([cap, inv]) => { const c = capitalDe(cap); if (!c || !unidadesEm(c).some((p) => p.dono === inv)) lim['invasao.' + cap] = APAGAR; });
  if (S.perda && lugaresQuePosso().includes(S.perda.lado) && !pecasEm(S.perda.regiao).some(([, p]) => p.dono === S.perda.lado && (S.perda.exata ? forcaDe(p) === S.perda.forca : forcaDe(p) <= S.perda.forca))) lim.perda = APAGAR;
  if (S.recuo && !b.ativa && lugaresQuePosso().includes(S.recuo.lado) && !unidadesEm(S.recuo.regiao).some((p) => p.dono === S.recuo.lado)) lim.recuo = APAGAR;
  if (Object.keys(lim).length && lugaresQuePosso().length) { await mudar(lim, lim.recuo ? 'Recuo encerrado: não sobrou unidade de ' + NOMES[S.recuo.lado] + ' na região ' + S.recuo.regiao + '.' : null); return; }
  if (b.ativa && !b.revelar) {
    const parts = participantes(b);
    const quemRevela = lugaresQuePosso().includes(b.atacante) || (!S.lugares[b.atacante] && lugaresQuePosso().includes(b.defensor));
    if (!S.perda && quemRevela && parts.length && parts.every((l) => b.escolheu && b.escolheu[l])) await mudar({ 'batalha.revelar': true }, 'Cartas de combate reveladas.');
  }
  if (b.ativa && b.revelar && b.defensor === 'neutro' && !(b.mostrou && b.mostrou.neutro) && lugaresQuePosso().includes(b.atacante) && S.rebeldes) {
    const ids = Object.values(S.rebeldes.baralho || {}); let usadas = Object.assign({}, S.rebeldes.usadas);
    let livres = ids.filter((id) => !usadas[id]); if (!livres.length) { usadas = {}; livres = ids; }
    const id = livres[Math.floor(Math.random() * livres.length)]; usadas[id] = true;
    const todas = ids.every((x) => usadas[x]);
    const c = G.rebeldeCartas.find((x) => x.id === id);
    const pr = { 'batalha.mostrou.neutro': id, 'rebeldes.usadas': todas ? {} : usadas }; let extra = '';
    if (id === 'r3' && pecasEm(b.regiao).some(([, p]) => p.dono === b.atacante && forcaDe(p) === 1)) { pr.perda = { regiao: b.regiao, lado: b.atacante, forca: 1, exata: true, motivo: 'Armadilha de Sucata' }; extra = ' Armadilha: ' + NOMES[b.atacante] + ' escolhe 1 unidade de força 1 que sai da batalha.'; }
    await mudar(pr, 'Os Rebeldes viraram ' + c.nome + ' (' + c.valor + ').' + extra + (todas ? ' O baralho dos Rebeldes foi embaralhado de novo.' : ''));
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
function renderInfo() {
  const el = $('#info'); if (!el) return;
  if (!meuLugar) { el.innerHTML = ''; return; }
  const l = meuLugar; const j = S.jog[l] || {};
  el.innerHTML = htmlResumo(l) + htmlNacao(l) + `
    <div class="conts"><div class="cont"><span>Reserva de Vida</span><button class="btn mini" data-acao="soma" data-c="reserva" data-d="-1" aria-label="menos">−</button><strong>${j.reserva || 0}</strong><button class="btn mini" data-acao="soma" data-c="reserva" data-d="1" aria-label="mais">+</button></div>
    <div class="cont"><span>Turnos</span><button class="btn mini" data-acao="soma" data-c="turnos" data-d="-1" aria-label="menos">−</button><strong>${j.turnos || 0}/${turnosEst()}</strong><button class="btn mini" data-acao="soma" data-c="turnos" data-d="1" aria-label="mais">+</button></div></div>
    <p class="nota">Os contadores servem só para corrigir erros.</p>` + htmlCartasBloco();
}
function renderLivre() { const b = $('#btn-livre'); if (b) { b.classList.toggle('on', livre); b.textContent = livre ? 'Mover livre: ligado (correção)' : 'Mover livre: desligado'; } }
function render() { if (!S) return; renderLivre(); renderInfo(); renderTopo(); renderMapa(); renderPainel(); renderBatalha(); renderLog(); }
function renderTopo() {
  const e = est(); const x = G.estacoes[e];
  $('#topo-info').innerHTML = `<strong>Mesa ${esc(cod)}</strong>${loja.modo === 'local' ? ' · teste local' : ''} · versão ${esc(G.versao)}`;
  $('#estacoes').innerHTML = G.estacoes.map((s, i) => `<div class="est${i === e ? ' atual' : ''}${i < e ? ' passada' : ''}">${ESTACAO[i]}<div><strong>${esc(s.nome)} · ${esc(s.evento)}</strong><span>${esc(s.efeito)}</span></div></div>`).join('') +
    (S.fim ? '<span class="fim">Fim do jogo</span>' : `<button data-acao="fim-estacao" class="btn">${e >= 3 ? 'Encerrar o jogo' : 'Encerrar ' + esc(x.nome.toLowerCase())}</button>`);
  const vm = vidaMapa(); const lim = limiteMundo();
  $('#est-efeito').innerHTML = `<strong>Placar:</strong> ${LUGARES.map((l) => `<span style="color:${G.nacoes[l].cor};font-weight:700">${esc(NOMES[l])} ${pontos(l)}</span>`).join(' · ')}
    · <strong>Vida do mapa:</strong> ${vm} (o mundo morre com ${lim} ou menos) · <strong>Fim da estação:</strong> ${esc(x.fim)}`;
  const v = S.fim ? null : daVez();
  const rv = $('#reserva-topo'); if (rv) rv.innerHTML = meuLugar ? `${folha(true)}<span>Sua reserva</span><strong>${(S.jog[meuLugar] || {}).reserva || 0}</strong><span>Vida</span>` : '';
  $('#vez').innerHTML = S.fim ? '' : v ? `<span class="vez-ficha" style="--cor:${G.nacoes[v].cor}">${glifo(v)}</span>Vez de <strong style="color:${G.nacoes[v].cor}">${esc(NOMES[v])}</strong> · turno ${((S.jog[v] || {}).turnos || 0) + 1} de ${turnosEst()}${v === meuLugar ? ' <b class="sua">sua vez</b>' : ''}`
    : '<strong>Todos fizeram os turnos da estação:</strong> encerre-a.';
  $('#lugar').innerHTML = loja.modo === 'local'
    ? `Jogando como <strong style="color:${G.nacoes[meuLugar || LUGARES[0]].cor}">${esc(quem())}</strong> <button class="btn mini" data-acao="trocar-lugar">Trocar de lado</button>`
    : (meuLugar ? `Você joga com <strong style="color:${G.nacoes[meuLugar].cor}">${esc(quem())}</strong>` : 'Escolha um lado no painel');
}
const nomeTerreno = (t) => ({ agua: 'água', ruina: 'ruína' }[t] || t);
// escala do mapa: encolhe (até 70%) para as três colunas caberem na tela
let escMapa = 1;
function aplicarEscala() {
  const mapa = $('#mapa'); if (!S || !S.mapa) return;
  const livre = window.innerWidth - 40 - 40 - 440 - 400;
  escMapa = Math.min(1, Math.max(0.7, livre / S.mapa.largura));
  mapa.style.transform = escMapa < 1 ? `scale(${escMapa})` : ''; mapa.style.transformOrigin = '0 0';
  mapa.style.marginBottom = escMapa < 1 ? (-S.mapa.altura * (1 - escMapa)) + 'px' : '';
  $('.col-mapa').style.width = (S.mapa.largura * escMapa + 10) + 'px';
}
window.addEventListener('resize', () => { if (S) aplicarEscala(); });
function renderMapa() {
  const mapa = $('#mapa'); const chave = cod + ':' + S.criado;
  if (mapa.dataset.pronto !== chave) {
    mapa.style.width = S.mapa.largura + 'px'; mapa.style.height = S.mapa.altura + 'px';
    mapa.innerHTML = REG().map((r) => `<div class="hex${r.capital ? ' capital' : ''}" data-r="${r.id}" style="left:${r.left}px;top:${r.top}px">
      <div class="hn">${r.id}</div><div class="ht">${esc(r.nome)}</div>
      <div class="hv">${r.capital ? 'Capital · ' + esc(NOMES[r.capital]) : esc(nomeTerreno(r.terreno))}${G.terrenoDefensivo.includes(r.terreno) && !r.capital ? ' · +1 defesa' : ''}</div>
      <div class="vida" data-vida="${r.id}"></div><div class="dom" data-dom="${r.id}"></div><div class="teia" data-teia="${r.id}"></div></div>`).join('') + '<div id="pecas"></div>';
    REG().forEach((r) => { const el = mapa.querySelector(`.hex[data-r="${r.id}"]`); el.style.backgroundImage = r.capital ? fundoCapital(r.capital, G.nacoes[r.capital].cor, r.terreno, r.id) : fundoTerreno(r.terreno, r.id); });
    mapa.dataset.pronto = chave;
  }
  aplicarEscala();
  REG().forEach((r) => {
    const tt = teiaDe(r.id); const te = mapa.querySelector(`[data-teia="${r.id}"]`);
    if (te && te.dataset.t !== tt) { te.dataset.t = tt; te.innerHTML = tt ? marcaTeia(G.nacoes[tt].cor) : ''; te.title = tt ? 'Teia de ' + NOMES[tt] : ''; }
    const v = vidaR(r.id); const el = mapa.querySelector(`[data-vida="${r.id}"]`);
    if (r.capital) { el.innerHTML = '<span class="rende">' + folha(true) + 'rende ' + ((G.nacoes[r.capital] || {}).capitalColher || 1) + ' ao colher' + '</span>'; return; }
    const hx = mapa.querySelector(`.hex[data-r="${r.id}"]`); hx.classList.toggle('morta', v === 0);
    const dn = dono(r.id); const dm = mapa.querySelector(`[data-dom="${r.id}"]`);
    if (dm.dataset.d !== dn) { dm.dataset.d = dn; dm.innerHTML = dn ? `<button class="bandeira" data-acao="dom-limpar" data-r="${r.id}" style="--cor:${G.nacoes[dn].cor}" title="Região de ${esc(NOMES[dn])} (clique para tirar o domínio, só para corrigir)">${glifo(dn)}</button>` : ''; hx.style.setProperty('--dom', dn ? G.nacoes[dn].cor : 'transparent'); hx.classList.toggle('dominada', !!dn); }
    el.innerHTML = Array.from({ length: G.vidaMax }, (_, k) => k + 1).map((i) => `<button class="pt" data-acao="vida" data-r="${r.id}" data-v="${i}" aria-label="Vida ${i} na região ${r.id}">${folha(i <= v)}</button>`).join('') + (v === 0 ? '<span class="devast">morta</span>' : '');
  });
  const camada = $('#pecas'); const vistos = new Set();
  Object.entries(S.pecas || {}).forEach(([id, p]) => {
    vistos.add(id);
    let el = camada.querySelector(`[data-id="${id}"]`);
    if (!el) { el = document.createElement('div'); el.dataset.id = id; el.addEventListener('pointerdown', iniciarArraste); camada.appendChild(el); }
    if (arrastando && arrastando.id === id) return;
    const u = TIPOS[p.t] || { rot: '•', nome: p.t, forca: 0 };
    const N = G.nacoes[p.dono];
    el.className = 'peca f' + (u.forca || 0) + ' t-' + p.t + (p.dono === 'neutro' ? ' rebelde' : '') + (G.comuns.some((c) => c.tipo === p.t) || p.dono === 'neutro' ? '' : ' exclusiva') + (p.mole ? ' mole' : '');
    const k = p.t + '|' + p.dono; if (el.dataset.k !== k) { el.innerHTML = ficha(p.t, p.dono); el.dataset.k = k; }
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.style.setProperty('--cor', N ? N.cor : '#5a5a5a');
    el.title = u.nome + ' (força ' + forcaDe(p) + (p.mole ? ', em muda' : '') + ') · ' + (NOMES[p.dono] || '');
  });
  camada.querySelectorAll('[data-id]').forEach((el) => { if (!vistos.has(el.dataset.id)) el.remove(); });
}
function iniciarArraste(ev) {
  const id = ev.currentTarget.dataset.id; const p = S.pecas[id]; if (!p) return;
  ev.preventDefault(); const el = ev.currentTarget; el.setPointerCapture(ev.pointerId);
  const box = $('#mapa').getBoundingClientRect();
  arrastando = { id, el, dx: (ev.clientX - box.left) / escMapa - p.x, dy: (ev.clientY - box.top) / escMapa - p.y };
  el.classList.add('arrastando');
  const mover = (e) => { const b = $('#mapa').getBoundingClientRect(); el.style.left = ((e.clientX - b.left) / escMapa - arrastando.dx) + 'px'; el.style.top = ((e.clientY - b.top) / escMapa - arrastando.dy) + 'px'; };
  const soltar = async (e) => {
    el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', soltar); el.classList.remove('arrastando');
    const lixo = $('#reserva-zona').getBoundingClientRect();
    const dentro = e.clientX >= lixo.left && e.clientX <= lixo.right && e.clientY >= lixo.top && e.clientY <= lixo.bottom;
    const b = $('#mapa').getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(S.mapa.largura, (e.clientX - b.left) / escMapa - arrastando.dx)));
    const y = Math.round(Math.max(0, Math.min(S.mapa.altura, (e.clientY - b.top) / escMapa - arrastando.dy)));
    const pid = arrastando.id; arrastando = null;
    if (dentro) { const pp = S.pecas[pid]; await mudar({ ['pecas.' + pid]: APAGAR }, quem() + ' tirou do mapa: ' + rotulo(pp) + '.'); }
    else {
      const pp = S.pecas[pid]; const destino = regiaoDe({ x, y });
      const pm = { ['pecas.' + pid + '.x']: x, ['pecas.' + pid + '.y']: y }; let msgD = null;
      if (pp && ehUnidade(pp) && G.nacoes[pp.dono] && !livre) {
        if (S.recuo && S.recuo.lado === pp.dono && regiaoDe(pp) === S.recuo.regiao) { aviso('Use o painel de recuo, embaixo do mapa.'); renderMapa(); return; }
        if ((S.jog[pp.dono] || {}).ninhada) { aviso('Você está recrutando neste turno: clique em Concluir Recrutar antes de mover unidades.'); renderMapa(); return; }
        if (pp.dono !== daVez()) { aviso('Só quem está na vez move unidades. (Para corrigir algo, ligue "Mover livre".)'); renderMapa(); return; }
      }
      if (pp && destino && ehUnidade(pp) && G.nacoes[pp.dono] && !livre) {
        const orig = (S.marcha || {})[pid] ?? regiaoDe(pp);
        const juntas = unidadesEm(orig).filter((q) => q.dono === pp.dono).length + Object.entries(S.marcha || {}).filter(([id, o]) => o === orig && S.pecas[id] && S.pecas[id].dono === pp.dono && regiaoDe(S.pecas[id]) !== orig).length;
        const passos = (pp.t === 'vespa' && tem(pp.dono, 'asas')) || (tem(pp.dono, 'correnteza') && regiao(orig) && regiao(orig).terreno === 'agua') || (tem(pp.dono, 'migracao') && juntas >= 3) ? 2 : 1;
        // de passagem só por regiões onde a unidade poderia parar sem batalha: sem inimigos, sem teia alheia e não viva de outra nação
        const passa = (v) => !inimigosEm(v, pp.dono).length && !(teiaDe(v) && teiaDe(v) !== pp.dono) && !(dono(v) && dono(v) !== pp.dono && (regiao(v).capital || vidaR(v) > 0));
        const alcance = new Set(vizinhos(orig)); if (passos === 2) [...alcance].filter(passa).forEach((v) => vizinhos(v).forEach((w) => alcance.add(w)));
        if (orig && destino !== orig && !alcance.has(destino)) { aviso((passos === 2 ? 'Esta unidade anda até 2 regiões, sem atravessar região com inimigo, teia ou território alheio' : 'Cada unidade anda 1 região') + ' por Marcha: da região ' + orig + ' só pode ir para uma vizinha. (Para corrigir algo, ligue "Mover livre".)'); renderMapa(); return; }
        if (orig && destino !== orig && !((S.marcha || {})[pid]) && pp.dono === daVez()) pm['marcha.' + pid] = orig;
      }
      if (pp && destino && ehUnidade(pp) && pp.dono !== 'neutro') {
        const n = minhasEm(destino, pp.dono) + (regiaoDe(pp) === destino ? 0 : 1);
        if (n > limiteRegiao(destino, pp.dono) && !livre) { aviso('Limite de ' + limiteRegiao(destino, pp.dono) + ' unidades de ' + NOMES[pp.dono] + ' na região ' + destino + '.'); renderMapa(); return; }
        if (inimigosEm(destino, pp.dono).length) batSel = { r: destino, atk: pp.dono };
      }
      if (pp && destino && ehUnidade(pp) && G.nacoes[pp.dono] && !regiao(destino).capital && !inimigosEm(destino, pp.dono).length) {
        const dn = dono(destino);
        if (!dn) { pm['dominio.r' + destino] = pp.dono; msgD = NOMES[pp.dono] + ' dominou a região ' + destino + '.'; }
        else if (dn !== pp.dono && vidaR(destino) === 0) { pm['dominio.r' + destino] = pp.dono; msgD = NOMES[pp.dono] + ' tomou a região morta ' + destino + ' sem resistência.'; }
        else if (dn !== pp.dono) { aviso('A região ' + destino + ' é de ' + NOMES[dn] + '. Ao Concluir Marcha haverá batalha: sem unidades lá, quem defende vale só o apoio e uma carta.'); batSel = { r: destino, atk: pp.dono }; }
      }
      await mudar(pm, msgD);
    }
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
  pn.innerHTML = '<h2 class="titulo-col">Ações do turno</h2>' + htmlAcoes();
}
function htmlCartasBloco() {
  const b = S.batalha || {}; const devo = b.ativa && participantes(b).includes(meuLugar) && !(b.escolheu || {})[meuLugar];
  const ver = devo ? 'minhas' : aba;
  const adv = () => LUGARES.filter((l) => l !== meuLugar).map((l) => { const us = Object.keys((S.jog[l] || {}).usadas || {}).length; const tot = G.nacoes[l].cartas.length;
    return `<p class="hab"><strong style="color:${G.nacoes[l].cor}">${esc(NOMES[l])}</strong></p><div class="mao-oculta" style="--cor:${G.nacoes[l].cor}">${Array.from({ length: tot - us }, () => `<div class="verso">${glifo(l)}</div>`).join('')}</div><p class="nota"><strong>${tot - us} de ${tot} cartas na mão.</strong> Quais são fica em segredo: é o blefe.</p>`; }).join('');
  return `<div class="cartas-bloco"><div class="abas"><button class="aba${ver === 'minhas' ? ' on' : ''}" data-acao="aba" data-a="minhas">Minhas cartas</button><button class="aba${ver === 'adv' ? ' on' : ''}" data-acao="aba" data-a="adv">Adversário</button></div>
    ${ver === 'adv' ? adv() + LUGARES.filter((l) => l !== meuLugar).map((l) => `<details class="det-nacao"><summary>Ficha de ${esc(NOMES[l])}</summary>${htmlNacao(l)}</details>`).join('') : htmlCartas(meuLugar, true)}</div>`;
}
function htmlNacao(l) {
  const N = G.nacoes[l]; const j = S.jog[l] || {};
  return `<div class="nacao" style="--cor:${N.cor}"><h2>${esc(N.nome)} <small>${esc(N.papel)}</small></h2>
    <p class="hab"><strong>Traço —</strong> ${esc(N.traco)}</p>
    <p class="hab"><strong>Ação própria — ${esc(N.acao.nome)}:</strong> ${esc(N.acao.texto)}</p>
    <p class="hab">${N.unidades.map((u) => `<strong>${esc(u.nome)}</strong> (força ${u.forca}${u.custo ? ', custo ' + u.custo : ''}): ${esc(u.texto)}`).join('<br>')}</p>
    ${(N.adaptacoes || []).some((x) => tem(l, x.id)) ? `<p class="hab"><strong>Adaptações:</strong> ${N.adaptacoes.filter((x) => tem(l, x.id)).map((x) => `<strong>${esc(x.nome)}</strong> (${esc(x.texto)})`).join(' · ')}</p>` : ''}
    <p class="hab"><strong>Regiões dominadas:</strong> ${dominadas(l).length - 1} · <strong>Tributo no fim da estação:</strong> +${tributoPrevisto(l)} (teto ${G.tetoTributo}) · <strong>Unidades em campo:</strong> ${unidadesDe(l)}/${limiteDe(l)} · <strong>Reserva:</strong> ${j.reserva || 0} Vida · <strong>Turnos nesta estação:</strong> ${j.turnos || 0}/${turnosEst()} · <strong>Pontos:</strong> ${pontos(l)}</p></div>`;
}
function alvosAcao(l) {
  const N = G.nacoes[l];
  if (N.acao.nome === 'Pastorear') return dominadas(l).filter((id) => !regiao(id).capital && !inimigosEm(id, l).length && vidaR(id) > 0 && vidaR(id) <= (tem(l, 'pastolargo') ? 2 : 1));
  if (N.acao.nome === 'Tecer') {
    if (teiasDe(l) >= maxTeias(l)) return [];
    return REG().filter((r) => !teiaDe(r.id) && !inimigosEm(r.id, l).length && (dono(r.id) === l || unidadesEm(r.id).some((p) => p.dono === l))).map((r) => r.id);
  }
  if (N.acao.nome === 'Enxamear') {
    const minhas = dominadas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0 && !inimigosEm(id, l).length);
    if (!tem(l, 'feromonio')) return minhas;
    const extra = REG().filter((r) => !r.capital && !dono(r.id) && vidaR(r.id) > 0 && !inimigosEm(r.id, l).length && vizinhos(r.id).some((v) => dono(v) === l)).map((r) => r.id);
    return minhas.concat(extra.filter((id) => !minhas.includes(id)));
  }
  if (N.acao.nome === 'Muda') return REG().filter((r) => unidadesEm(r.id).some((p) => p.dono === l && p.t === 'guerreiro')).map((r) => r.id);
  return [];
}
function iniciarBatalha(rid, atk) {
  const outros = donosEm(rid).filter((x) => x !== atk); const dn = dono(rid);
  const def = outros[0] || (dn && dn !== atk ? dn : '');
  if (!def) { aviso('Não há defensor nessa região. Arraste primeiro as unidades do atacante para lá.'); return null; }
  const nb = { ativa: true, regiao: rid, atacante: atk, defensor: def, escolheu: {}, revelar: false, mostrou: {}, vazia: !outros.length };
  const pb = { batalha: nb, ['lutas.r' + rid]: true }; if (def === 'neutro') pb['rebeldes.atacados.r' + rid] = true; let extra = '';
  const pe = pecasEm(rid);
  if (pe.some(([, p]) => p.dono === atk && p.t === 'tamarutaca')) {
    const ops = pe.filter(([, p]) => p.dono === def && forcaDe(p) === 1);
    if (ops.length && G.nacoes[def]) { pb.perda = { regiao: rid, lado: def, forca: 1, exata: true, motivo: 'Tamarutaca' }; extra = ' Tamarutaca: ' + NOMES[def] + ' escolhe 1 unidade de força 1 que sai antes da batalha.'; }
    else if (ops.length) { pb['pecas.' + ops[0][0]] = APAGAR; extra = ' Tamarutaca: ' + rotulo(ops[0][1]) + ' sai antes da batalha.'; }
  }
  return [pb, NOMES[atk] + ' ataca ' + NOMES[def] + ' na região ' + rid + (nb.vazia ? ' (sem unidades: defende o território)' : '') + '.' + extra];
}
// regiões onde a marcha de l criou combate e que ainda não foram resolvidas
function disputadas(l) {
  return REG().filter((r) => !(S.lutas || {})['r' + r.id] && unidadesEm(r.id).some((p) => p.dono === l)
    && !(r.capital && (S.invasao || {})[r.capital] === l && !inimigosEm(r.id, l).length)
    && (inimigosEm(r.id, l).length || (dono(r.id) && dono(r.id) !== l && (r.capital || vidaR(r.id) > 0)))).map((r) => r.id);
}
function htmlResumo(l) {
  const N = G.nacoes[l]; const j = S.jog[l] || {}; const e = est(); const r = j.reserva || 0; const v = S.fim ? null : daVez();
  const melhor = controladas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0).map((id) => Math.min(N.colheita, vidaR(id))).sort((a, b) => b - a).slice(0, G.regioesColher[e]).reduce((s, x) => s + x, 0) + (controladas(l).includes(capitalDe(l)) ? (N.capitalColher || 1) : 0);
  const custos = G.comuns.concat(N.unidades).filter((u) => u.custo); const barata = Math.min(...custos.map((u) => u.custo));
  const vaga = limiteDe(l) - unidadesDe(l); const alvos = alvosAcao(l).length;
  const ok = (b) => (b ? 'ok' : 'nao');
  const linhas = [
    [ok(melhor > 0), icone('colher'), 'Colher', `até +${melhor} Vida`],
    [ok(r >= barata && vaga > 0 || e === 0), icone('recrutar'), 'Recrutar', vaga <= 0 ? 'limite de unidades cheio' : `${r} Vida na reserva · unidades a partir de ${barata}${e === 0 ? ' · +1 Recruta grátis' : ''}`],
    [ok(e !== 3 || r >= 1), icone('marchar'), 'Marchar', e === 3 ? 'custa 1 Vida (inverno)' : 'grátis'],
    [ok(r >= N.acao.custo && alvos > 0), glifo(l), N.acao.nome, `custa ${N.acao.custo} Vida · ${alvos ? alvos + (alvos > 1 ? ' regiões possíveis' : ' região possível') : 'nenhuma região possível'}`],
  ];
  const falta = (N.adaptacoes || []).filter((x) => !tem(l, x.id));
  if (falta.length === (N.adaptacoes || []).length && falta.length) linhas.push([ok(falta.some((x) => r >= x.custo)), icone('evoluir'), 'Evoluir', falta.map((x) => x.nome + ' (' + x.custo + ')').join(' · ')]);
  if (capitalOcupada(l)) linhas.splice(1, 1, [portas(l).length ? 'ok' : 'nao', icone('recrutar'), 'Recrutar', portas(l).length ? 'capital ocupada: nasce numa vizinha sua (' + portas(l).join(', ') + ')' : 'capital ocupada e nenhuma vizinha sua: impossível']);
  const t = j.turnos || 0;
  const topo = S.fim ? 'Fim do jogo.' : t >= turnosEst() ? 'Você já fez todos os turnos desta estação.' : v === l ? `<strong>Sua vez</strong> · turno ${t + 1} de ${turnosEst()}. Escolha 1 ação:` : `Vez de <strong>${esc(NOMES[v] || '—')}</strong>. Seu próximo turno é o ${t + 1} de ${turnosEst()}. Opções:`;
  return `<div class="resumo${v === l ? ' minha' : ''}" style="--cor:${N.cor}"><p>${topo}</p><ul>${linhas.map(([c, ic, nome, txt]) => `<li class="${c}">${ic}<strong>${esc(nome)}</strong><span>${txt}</span></li>`).join('')}</ul>
    <p class="nota">Fim da estação: Tributo de +${tributoPrevisto(l)} (regiões suas vivas que ninguém colheu, teto ${G.tetoTributo}). Batalhar não gasta turno: acontece quando você marcha para onde há inimigos ou para região de outra nação.</p></div>`;
}
function htmlAcoes() {
  const l = meuLugar; const N = G.nacoes[l]; const j = S.jog[l] || {}; const e = est();
  const minhas = controladas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0);
  [...selColher].forEach((id) => { if (!minhas.includes(id)) selColher.delete(id); });
  const max = G.regioesColher[e]; const temCapital = controladas(l).includes(capitalDe(l));
  const ganho = [...selColher].reduce((s, id) => s + Math.min(N.colheita, vidaR(id)), 0) + (temCapital ? (N.capitalColher || 1) : 0);
  return `
    ${(j.turnos || 0) >= turnosEst() ? '<p class="nota"><strong>Você já fez todos os turnos desta estação.</strong></p>' : ''}
    <div class="secao"><div class="sec-topo"><strong>${icone('colher')}Colher</strong></div>
      <p>Escolha até ${max} regiões onde você tem unidades${N.colheita > 1 ? ' (Praga: 2 fichas de cada)' : ''}. A capital rende +${N.capitalColher || 1} sozinha. Região colhida não paga Tributo nesta estação.</p>
      <div class="marcs">${minhas.length ? minhas.map((id) => `<button class="marc${selColher.has(id) ? ' tirado sel' : ''}" data-acao="sel-colher" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)} · ${vidaR(id)} Vida</button>`).join('') : '<span class="nota">Nenhuma região com unidades suas e Vida fora da capital.</span>'}</div>
      <div class="linha-btn"><button class="btn" data-acao="colher">Colher (+${ganho} Vida)</button></div></div>
    <div class="secao"><div class="sec-topo"><strong>${icone('recrutar')}Recrutar</strong></div>
      ${capitalOcupada(l) ? (portas(l).length ? `<p><strong>Capital ocupada:</strong> as unidades nascem numa vizinha da capital que você domina. Onde:</p><div class="marcs">${portas(l).map((id) => `<button class="marc${ondeNasce(l) === id ? ' sel' : ''}" data-acao="nasce" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}</button>`).join('')}</div>` : '<p><strong>Capital ocupada</strong> e nenhuma vizinha dela é sua: não há onde recrutar.</p>') : '<p>Cada compra paga o custo e põe a unidade na capital. Ela sai de lá marchando, 1 região por vez. Limite: 4 unidades por região, 6 na sua capital.</p>'}
      <div class="marcs">${G.comuns.concat(N.unidades).map((u) => u.custo ? `<button class="marc" data-acao="comprar" data-t="${u.tipo}"><b>${u.custo}</b> ${esc(u.nome)} (força ${u.forca})</button>` : '').join('')}
</div>${e === 0 ? '<p class="nota"><strong>Ninhada:</strong> ao clicar em Concluir Recrutar, você ganha 1 Recruta grátis (mesmo sem comprar nada).</p>' : ''}
      <div class="linha-btn"><button class="btn" data-acao="fim-recrutar">Concluir Recrutar (conta o turno)</button></div></div>
    <div class="secao"><div class="sec-topo"><strong>${icone('marchar')}Marchar</strong></div>
      <p>Cada unidade anda <strong>1 região</strong> (para uma vizinha). Arraste quantas quiser e clique em <strong>Concluir Marcha</strong>. Se alguma entrou onde há inimigos ou em região viva de outra nação, a batalha começa sozinha; depois de cada batalha, clique de novo até o turno terminar. Região morta de outra nação é tomada sem batalha.${e === 3 ? ' <strong>Inverno: marchar custa 1 Vida.</strong>' : ''}</p>
      ${N.unidades.some((u) => u.tipo === 'tecela') && tecelasArmam(l).length ? `<p class="nota"><strong>Tecelãs:</strong> ao concluir, armam teia na região ${tecelasArmam(l).join(', ')}.</p>` : ''}
      <div class="linha-btn"><button class="btn" data-acao="marchar">Concluir Marcha${e === 3 ? ' (−1 Vida)' : ''}</button></div></div>
    <div class="secao propria"><div class="sec-topo"><strong>${glifo(l)}${esc(N.acao.nome)}</strong></div>
      <p>${esc(N.acao.texto)}</p>
      <div class="marcs">${alvosAcao(l).map((id) => `<button class="marc" data-acao="acao-nacao" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}${N.acao.nome === 'Enxamear' ? ' · ' + vidaR(id) + ' Vida' : ''}</button>`).join('') || `<span class="nota">${N.acao.nome === 'Enxamear' && tem(l, 'feromonio') ? 'Nenhuma região possível.' : esc(N.acao.vazio)}</span>`}</div>
      <p class="nota">Clique na região: a mesa cobra ${N.acao.custo} Vida, ${esc(N.acao.nota)} e conta o turno.</p>
      <div class="linha-btn">
      ${!livre ? '' : N.unidades.filter((u) => !u.custo).map((u) => `<button class="btn sec" data-acao="gratis" data-t="${u.tipo}">+ ${esc(u.nome)} (por efeito)</button>`).join('')}</div></div>
    <div class="secao"><div class="sec-topo"><strong>${icone('evoluir')}Evoluir</strong></div>
      <p>Escolha <strong>1 Adaptação por partida</strong>: paga em Vida, gasta o turno e vale até o fim.</p>
      <div class="adapts">${(N.adaptacoes || []).map((x) => `<div class="adapt${tem(l, x.id) ? ' tenho' : ''}"><div><strong>${esc(x.nome)}</strong> <span class="custo">${x.custo} Vida</span><br><span>${esc(x.texto)}</span></div>${tem(l, x.id) ? '<span class="tag">escolhida</span>' : (N.adaptacoes.some((y) => tem(l, y.id)) ? '' : `<button class="btn mini" data-acao="evoluir" data-id="${x.id}"${(j.reserva || 0) < x.custo ? ' disabled' : ''}>Evoluir</button>`)}</div>`).join('')}</div></div>`;
}
function htmlCartas(l, minhas) {
  const N = G.nacoes[l]; const usadas = (S.jog[l] || {}).usadas || {}; const b = S.batalha || {};
  const participa = b.ativa && participantes(b).includes(l); const escolheuJa = participa && b.escolheu && b.escolheu[l];
  const escolhida = minhas && P ? P.escolhida : ''; const recup = minhas ? (S.jog[l] || {}).recupera : null;
  return `${minhas ? `<p class="nota">Só você vê qual carta escolheu. ${participa ? (escolheuJa ? 'Você já escolheu a carta desta batalha.' : '<strong>Batalha em andamento:</strong> escolha uma carta.') : 'Quando houver batalha com você, escolha a carta aqui.'}</p>` : '<h3>Cartas</h3>'}
    <div class="cartas">${N.cartas.map((c) => { const usada = usadas[c.id]; const sel = escolhida === c.id;
      return `<div class="carta${usada ? ' usada' : ''}${sel ? ' escolhida' : ''}" style="--cor:${N.cor}"><div class="cbanda"><span class="val">${c.valor}</span>${esc(c.nome)}</div>${arteCarta(c.id, N.cor)}<p>${esc(c.texto)}</p>
      ${minhas ? (usada ? (recup && recup.menos !== c.id ? `<button class="btn mini" data-acao="recuperar" data-c="${c.id}">Recuperar</button>` : '<span class="tag">usada</span>') : (participa && !escolheuJa && !b.revelar ? `<button class="btn mini" data-acao="escolher" data-c="${c.id}">Escolher</button>` : (sel ? '<span class="tag">escolhida</span>' : ''))) : (usada ? '<span class="tag">usada</span>' : '')}</div>`; }).join('')}</div>
    ${minhas ? '<p class="nota">Quem perde uma batalha recupera 1 carta usada, menos a que jogou nela (o botão Recuperar aparece só então). Quando as 5 forem usadas, voltam todas sozinhas.</p>' : ''}`;
}
function bonus(b, lado) {
  const r = regiao(b.regiao); const e = est(); const itens = [];
  if (b.vazia && lado === b.defensor) { const a = apoio(b.regiao, lado); return a ? [['apoio', a]] : []; }
  if (lado === b.defensor && G.terrenoDefensivo.includes(r.terreno)) itens.push(['terreno', 1]);
  const N = G.nacoes[lado];
  if (N && N.bonusDefesaAgua && lado === b.defensor && (r.terreno === 'agua' || r.capital === lado)) itens.push(['Carapaça', N.bonusDefesaAgua]);
  if (N && lado === b.defensor) { const a = apoio(b.regiao, lado); if (a) itens.push(['apoio', a]); }
  if (N && lado === b.atacante) { const fl = flanco(b.regiao, lado); if (fl) itens.push(['flanco', fl]); }
  if (N && N.bando) { const n = unidadesEm(b.regiao).filter((p) => p.dono === lado).reduce((s, p) => s + (p.t === 'lobo' ? 2 : 1), 0); if (n >= 3) itens.push(['Bando', 1]); }
  if (N && lado === b.defensor && tem(lado, 'tocaia') && teiaPerto(b.regiao, lado)) itens.push(['Tocaia', 1]);
  if (N && lado === b.defensor && tem(lado, 'sentinelas') && unidadesEm(b.regiao).some((p) => p.dono === lado && p.t === 'larva')) itens.push(['Sentinelas', 1]);
  return itens;
}
function forcaBase(b, lado) { return unidadesEm(b.regiao).filter((p) => p.dono === lado).reduce((s, p) => s + forcaDe(p), 0); }
const cartaPorId = (lado, id) => (G.nacoes[lado] ? G.nacoes[lado].cartas : G.rebeldeCartas).find((x) => x.id === id);
// efeito da carta que a mesa sabe calcular: [modificador, explicação]
function efeitoCarta(b, lado, c) {
  if (!c) return [0, ''];
  const r = regiao(b.regiao); const minhas = unidadesEm(b.regiao).filter((p) => p.dono === lado);
  let m = [0, ''];
  switch (c.id) {
    case 'i1': { const lv = minhas.filter((p) => p.t === 'larva').length; if (lv) m = [lv, 'Larvas']; break; }
    case 'i2': if (lado === b.atacante) m = [Math.floor(minhas.length / 2), 'Enxame']; break;
    case 'i5': if (minhas.length < 3) m = [-c.valor, 'menos de 3 unidades']; break;
    case 'c1': if (r.terreno === 'agua' || vizinhos(r.id).some((v) => regiao(v).terreno === 'agua')) m = [2, 'Maré Alta']; break;
    case 'c2': if (lado === b.defensor && minhas.length >= 2) m = [1, 'Muralha']; break;
    case 'c5': if (!minhas.some((p) => p.t === 'tamarutaca')) m = [-c.valor, 'sem Tamarutaca']; break;
    case 'r4': if (['ruina', 'cidade'].includes(r.terreno)) m = [1, 'Barricada']; break;
    case 'a1': if ((S.pegos || {})['r' + r.id]) m = [3, 'Emboscada']; break;
    case 'm1': if (minhas.length > 2) m = [minhas.length - 2, 'Estouro']; break;
    case 'm2': if (lado === b.atacante) m = [1, 'Uivo']; break;
    case 'a4': { const out = b.atacante === lado ? b.defensor : b.atacante; if (G.nacoes[out] && ((S.jog[out] || {}).reserva || 0) > ((S.jog[lado] || {}).reserva || 0)) m = [1, 'Oportunista']; break; }
    case 'a5': if (!teiaPerto(r.id, lado)) m = [-2, 'sem teia perto']; break;
    case 'r8': m = [minhas.length, 'Grito']; break;
    default: break;
  }
  const oponente = lado === b.atacante ? b.defensor : b.atacante;
  if (m[0] > 0 && b.mostrou && b.mostrou[oponente] === 'm3') m = [0, 'anulado pelo Rugido'];
  if (lado === b.atacante && b.defensor === 'neutro' && b.mostrou && b.mostrou.neutro === 'r5' && m[0] > 0) m = [0, 'anulado pela Sabotagem'];
  return m;
}
function conta(b, lado) {
  const base = forcaBase(b, lado); const bon = bonus(b, lado); const id = b.mostrou && b.mostrou[lado]; const c = id ? cartaPorId(lado, id) : null;
  const ef = efeitoCarta(b, lado, c);
  return { base, bon, c, ef, total: base + bon.reduce((s, x) => s + x[1], 0) + (c ? c.valor : 0) + ef[0] };
}
function htmlRebeldes() {
  if (!S.rebeldes) return '';
  const ids = Object.values(S.rebeldes.baralho || {}); const us = S.rebeldes.usadas || {};
  return `<details class="reb"><summary><strong>Baralho dos Rebeldes nesta partida</strong> (${ids.filter((id) => !us[id]).length} de ${ids.length} por sair)</summary><ul>${ids.map((id) => { const c = G.rebeldeCartas.find((x) => x.id === id);
    return `<li class="${us[id] ? 'saiu' : ''}"><strong>${c.valor} · ${esc(c.nome)}</strong> — ${esc(c.texto)}${us[id] ? ' <em>(já saiu)</em>' : ''}</li>`; }).join('')}</ul></details>`;
}
function htmlPerda() {
  const pd = S.perda; if (!pd) return '';
  const ops = pecasEm(pd.regiao).filter(([, p]) => p.dono === pd.lado && (pd.exata ? forcaDe(p) === pd.forca : forcaDe(p) <= pd.forca));
  const pode = lugaresQuePosso().includes(pd.lado);
  return `<div class="recuo"><strong>${esc(pd.motivo[0].toUpperCase() + pd.motivo.slice(1))}: ${esc(NOMES[pd.lado])} perde 1 unidade (região ${pd.regiao})</strong>
    ${pode ? `<p>Escolha qual sai:</p><div class="marcs">${ops.map(([id, p]) => `<button class="marc" data-acao="perda-escolher" data-id="${id}">${esc(TIPOS[p.t].nome)} (força ${forcaDe(p)})</button>`).join('')}</div>` : `<p>Aguardando ${esc(NOMES[pd.lado])} escolher.</p>`}</div>`;
}
function htmlRecuo() {
  const rc = S.recuo; if (!rc) return '';
  const minhas = pecasEm(rc.regiao).filter(([, p]) => p.dono === rc.lado); const pode = lugaresQuePosso().includes(rc.lado);
  const nRec = pecasEm(rc.regiao).filter(([, p]) => p.dono === rc.lado).length - (rc.tirar || 0);
  const destinos = (rc.qualquer ? REG().map((r) => r.id).filter((id) => id !== rc.regiao) : vizinhos(rc.regiao)).filter((id) => dono(id) === rc.lado && !inimigosEm(id, rc.lado).length && minhasEm(id, rc.lado) + nRec <= limiteRegiao(id, rc.lado));
  let corpo;
  if (!pode) corpo = `<p>Aguardando ${esc(NOMES[rc.lado])} tirar ${rc.tirar} unidade(s) e recuar.</p>`;
  else if (!minhas.length) corpo = `<div class="marcs"><button class="marc" data-acao="recuo-ir" data-r="0">Concluir recuo (nenhuma unidade sobrou)</button></div>`;
  else if (rc.tirar > 0) corpo = `<p>Escolha ${rc.tirar === 1 ? 'a unidade' : 'as ' + rc.tirar + ' unidades'} que saem:</p><div class="marcs">${minhas.filter(([, p]) => p.t !== 'guarda' || minhas.every(([, q]) => q.t === 'guarda')).map(([id, p]) => `<button class="marc" data-acao="recuo-tirar" data-id="${id}">${esc(TIPOS[p.t].nome)} (força ${forcaDe(p)})</button>`).join('')}</div>${rc.larvas > 0 ? `<p class="nota">A próxima unidade tirada vira Larva de ${esc(NOMES[rc.para])}.</p>` : ''}${minhas.some(([, p]) => p.t === 'guarda') ? '<p class="nota">A Guarda de Coral só sai se for a única unidade.</p>' : ''}`;
  else if (!minhas.length) corpo = `<div class="marcs"><button class="marc" data-acao="recuo-ir" data-r="0">Concluir (nenhuma unidade sobrou)</button></div>`;
  else corpo = `<p>Recue as ${minhas.length} unidade(s) restantes para uma região vizinha que você domina:</p><div class="marcs">${destinos.map((id) => `<button class="marc" data-acao="recuo-ir" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}</button>`).join('') || '<button class="marc" data-acao="recuo-ir" data-r="0">Não há região sua vizinha: as unidades saem do mapa</button>'}</div>`;
  return `<div class="recuo"><strong>Recuo de ${esc(NOMES[rc.lado])} (região ${rc.regiao})</strong>${corpo}</div>`;
}
function renderBatalha() {
  const b = S.batalha || {}; const el = $('#batalha');
  if (S.perda) { el.innerHTML = htmlPerda() + (b.ativa ? '<p class="nota">A batalha continua depois da escolha.</p>' : (S.perda.teia ? '<p class="nota">Depois, clique de novo em Concluir Marcha.</p>' : '')); return; }
  if (!b.ativa && S.recuo) { el.innerHTML = htmlRecuo(); return; }
  if (!b.ativa) {
    el.innerHTML = `<div class="bat-linha">${icone('batalha')}<strong>Batalha</strong>
      <select id="bat-reg" aria-label="Região da batalha">${REG().map((r) => `<option value="${r.id}"${r.id === batSel.r ? ' selected' : ''}>${r.id} · ${esc(r.nome)}</option>`).join('')}</select>
      <select id="bat-atk" aria-label="Quem ataca">${LUGARES.map((l) => `<option value="${l}"${l === (batSel.atk || meuLugar) ? ' selected' : ''}>${esc(NOMES[l])} ataca</option>`).join('')}</select>
      <button class="btn" data-acao="bat-iniciar">Iniciar batalha</button></div>
      ${S.marchaBat ? `<p class="veredito">Batalha da marcha resolvida. ${esc(NOMES[daVez()] || '')}: clique em <strong>Concluir Marcha</strong> para a próxima batalha ou para encerrar o turno.</p>` : ''}
      <span class="nota">Batalhas de marcha começam sozinhas ao clicar em Concluir Marcha; use este painel só para casos especiais. Força = unidades + carta + bônus (floresta e cidade: +1 para quem defende; apoio: +1 por região vizinha de quem defende, até +2; flanco: +1 para quem ataca vindo de 2 regiões, +2 de 3). Empate: vence quem defende. A mesa calcula os efeitos de força das cartas e aplica os efeitos de Vida e dos Rebeldes.</span>` + htmlRebeldes();
    return;
  }
  const r = regiao(b.regiao); const lados = [b.atacante, b.defensor]; const contas = {};
  const linhas = lados.map((l) => {
    const k = contas[l] = conta(b, l); const N = G.nacoes[l];
    const cartaTxt = k.c ? `<strong>${esc(k.c.nome)}</strong> (${k.c.valor}${k.ef[0] ? (k.ef[0] > 0 ? ' +' : ' ') + k.ef[0] + ' ' + esc(k.ef[1]) : (k.ef[1] ? ', ' + esc(k.ef[1]) : '')}) — ${esc(k.c.texto)}`
      : l === 'neutro' ? (b.revelar ? 'virando…' : 'carta aleatória do baralho dos Rebeldes') : (b.escolheu && b.escolheu[l] ? 'escolheu (oculta)' : (S.lugares[l] ? 'escolhendo…' : 'sem jogador'));
    return `<div class="bat-lado" style="--cor:${N ? N.cor : '#5a5a5a'}">${k.c ? arteCarta(k.c.id, N ? N.cor : null) : `<div class="verso">${glifo(N ? l : 'rebelde')}</div>`}
      <div><strong>${esc(NOMES[l])} ${l === b.atacante ? '(ataca)' : '(defende)'}</strong> · unidades ${k.base}${k.bon.map((x) => ` + ${x[1]} ${x[0]}`).join('')}${b.revelar && k.c ? ` · <strong class="total">total ${k.total}</strong>` : ''}<br>carta: ${cartaTxt}</div></div>`;
  }).join('');
  const pronto = b.revelar && lados.every((l) => contas[l].c);
  const sug = pronto ? (contas[b.atacante].total > contas[b.defensor].total ? 'atk' : 'def') : '';
  el.innerHTML = `<div class="bat-topo">${icone('batalha')}<strong>Batalha na região ${r.id} · ${esc(r.nome)}</strong>
    ${!b.revelar ? '<button class="btn mini" data-acao="bat-revelar">Revelar já</button>' : ''}</div>${linhas}
    ${pronto ? `<p class="veredito">Pela conta da mesa: <strong>${esc(NOMES[sug === 'atk' ? b.atacante : b.defensor])} vence</strong> (${contas[b.atacante].total} × ${contas[b.defensor].total}${contas[b.atacante].total === contas[b.defensor].total ? ', empate fica com quem defende' : ''}).</p>` : ''}
    <div class="bat-topo"><button class="btn mini${sug === 'atk' ? ' sug' : ' sec'}" data-acao="bat-fim" data-v="atk">Atacante venceu</button>
    <button class="btn mini${sug === 'def' ? ' sug' : ' sec'}" data-acao="bat-fim" data-v="def">Defensor venceu</button>
    <button class="btn mini sec" data-acao="bat-cancelar">Cancelar</button></div>
    <p class="nota">Ao confirmar, a mesa tira 1 de Vida da região, paga a vitória e a pilhagem, aplica Devorar, Recife Vivo, Eclosão e as cartas dos Rebeldes, e tira os Rebeldes vencidos. Fica com vocês: quem perde escolhe as unidades que saem (atacante 2, defensor 1) e recua o resto.</p>` + htmlRebeldes();
}
function renderLog() {
  const itens = Object.values(S.log || {}).sort((a, b) => b.t - a.t).slice(0, 16);
  $('#log').innerHTML = itens.map((i) => `<li><time>${new Date(i.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time> ${esc(i.m)}</li>`).join('') || '<li>Nada ainda.</li>';
}

// ---------- ações ----------
// vez: quem fez menos turnos na estação; no empate, começa quem abre a estação (gira a cada estação)
function daVez() {
  const sent = LUGARES.filter((l) => S.lugares[l]); const lst = loja.modo === 'local' || !sent.length ? LUGARES : sent;
  const abre = LUGARES[est() % LUGARES.length]; const ordem = LUGARES.slice(LUGARES.indexOf(abre)).concat(LUGARES.slice(0, LUGARES.indexOf(abre))).filter((l) => lst.includes(l));
  const t = (l) => (S.jog[l] || {}).turnos || 0; const min = Math.min(...ordem.map(t));
  if (min >= turnosEst()) return null;
  return ordem.find((l) => t(l) === min);
}
const fimDeTurno = (patch, l) => {
  patch['jog.' + l + '.ninhada'] = APAGAR;
  patch.marcha = {}; patch.pegos = {}; patch.lutas = {}; patch.marchaBat = false; patch['jog.' + l + '.turnos'] = ((S.jog[l] || {}).turnos || 0) + 1;
  return patch;
};
function spawn(patch, t, dono, rid, n = 1) {
  const c = centro(rid); const ja = unidadesEm(rid).length + Object.entries(patch).filter(([k, v]) => /^pecas\.[^.]+$/.test(k) && v && v.t && regiaoDe(v) === Number(rid)).length;
  for (let i = 0; i < n; i++) { const s = SLOTS[(ja + i) % SLOTS.length]; patch['pecas.' + t.slice(0, 2) + rnd()] = { t, dono, x: c.x + s[0], y: c.y + s[1] }; }
}
async function acao(a, d) {
  const l = meuLugar; const j = l && S.jog[l]; const N = l && G.nacoes[l];
  if (['colher', 'comprar', 'ninhada', 'fim-recrutar', 'marchar', 'acao-nacao', 'evoluir'].includes(a) && l && !livre && daVez() !== l) { aviso(daVez() ? 'Não é a sua vez: agora é de ' + NOMES[daVez()] + '. (Para corrigir algo, ligue "Mover livre".)' : 'Todos já fizeram os turnos da estação: encerre-a.'); return; }
  if ((['comprar', 'ninhada', 'fim-recrutar'].includes(a) || (a === 'gratis' && d.t === 'recruta')) && l && capitalOcupada(l) && !portas(l).length) { aviso('Sua capital está ocupada e você não domina nenhuma vizinha livre dela: não há onde recrutar.'); return; }
  if (['colher', 'marchar', 'acao-nacao', 'evoluir'].includes(a) && l && j && j.ninhada && !livre) { aviso('Você já começou a Recrutar neste turno: continue recrutando e clique em Concluir Recrutar.'); return; }
  if (['colher', 'comprar', 'ninhada', 'gratis', 'fim-recrutar', 'acao-nacao', 'evoluir'].includes(a) && l && jaMoveu(l) && !livre) { aviso('Você já moveu unidades neste turno. Clique em Concluir Marcha, ou volte as unidades com "Mover livre" se foi engano.'); return; }
  switch (a) {
    case 'aba': aba = d.a; renderInfo(); break;
    case 'sentar': await sentar(d.l, !!d.forcar); break;
    case 'trocar-lugar': await sentar(LUGARES[(LUGARES.indexOf(meuLugar) + 1) % LUGARES.length]); break;
    case 'vida': { const atual = vidaR(d.r); const v = Number(d.v); const novo = atual === v ? v - 1 : v; await mudar({ ['vida.r' + d.r]: novo }, quem() + ': Vida da região ' + d.r + ' → ' + novo + (novo === 0 ? ' (morreu)' : '') + '.'); break; }
    case 'soma': { const v = Math.max(0, (j[d.c] || 0) + Number(d.d)); await mudar({ ['jog.' + l + '.' + d.c]: v }, quem() + ': ' + (d.c === 'reserva' ? 'reserva de Vida' : 'turnos') + ' → ' + v + '.'); break; }
    case 'sel-colher': { const id = Number(d.r); const max = G.regioesColher[est()]; if (selColher.has(id)) selColher.delete(id); else if (selColher.size < max) selColher.add(id); else aviso('No máximo ' + max + ' regiões nesta estação.'); renderPainel(); break; }
    case 'colher': {
      const patch = {}; let ganho = 0; const partes = [];
      [...selColher].forEach((id) => { const v = vidaR(id); const tira = Math.min(N.colheita, v); ganho += tira; patch['vida.r' + id] = v - tira; patch['colhidas.r' + id] = true; partes.push(id + (v - tira === 0 ? ' (morreu)' : '')); });
      if (controladas(l).includes(capitalDe(l))) { const cg = N.capitalColher || 1; ganho += cg; partes.push('capital +' + cg); }
      patch['jog.' + l + '.reserva'] = (j.reserva || 0) + ganho; fimDeTurno(patch, l); selColher = new Set();
      await mudar(patch, quem() + ' colheu ' + ganho + ' de Vida (' + (partes.join(', ') || 'nada') + ').'); break;
    }
    case 'comprar': {
      const u = G.comuns.concat(N.unidades).find((x) => x.tipo === d.t);
      if ((j.reserva || 0) < u.custo) { aviso('Vida insuficiente para ' + u.nome + '.'); break; }
      const nq = u.tipo === 'lobo' && tem(l, 'matilha') ? 2 : 1;
      if (!cabe(l, nq) || !cabeEm(ondeNasce(l), l, nq)) break;
      const patch = { ['jog.' + l + '.reserva']: j.reserva - u.custo, ['jog.' + l + '.ninhada']: true }; spawn(patch, u.tipo, l, ondeNasce(l), nq);
      await mudar(patch, quem() + ' recrutou ' + u.nome + ' (−' + u.custo + ' Vida).'); break;
    }
    case 'ninhada': {
      if (est() !== 0) { aviso('A Ninhada só vale na primavera.'); break; }
      if (j.ninhada) { aviso('A Ninhada dá 1 Recruta grátis por turno de Recrutar, e você já pegou o deste turno.'); break; }
      if (!cabe(l, 1)) break; const onde = ondeNasce(l); if (onde && !cabeEm(onde, l, 1)) break; if (!onde) { aviso('Não há onde recrutar.'); break; }
      const patch = { ['jog.' + l + '.ninhada']: true }; spawn(patch, 'recruta', l, onde);
      await mudar(patch, quem() + ' pegou o Recruta grátis da Ninhada.'); break;
    }
    case 'gratis': { if (!livre) { aviso('Ligue "Mover livre" para pôr unidades por efeito (correção).'); break; } if (!cabe(l, 1)) break; const patch = {}; spawn(patch, d.t, l, ondeNasce(l) || capitalDe(l)); await mudar(patch, quem() + ' colocou ' + TIPOS[d.t].nome + ' (sem custo).'); break; }
    case 'fim-recrutar': {
      const patch = {}; let msg = quem() + ' concluiu Recrutar.';
      if (est() === 0) { const onde = ondeNasce(l); if (onde && unidadesDe(l) < limiteDe(l) && minhasEm(onde, l) < limiteRegiao(onde, l)) { spawn(patch, 'recruta', l, onde); msg += ' Ninhada: +1 Recruta grátis.'; } else msg += ' Ninhada: sem espaço para o Recruta grátis.'; }
      await mudar(fimDeTurno(patch, l), msg); break;
    }
    case 'marchar': {
      if ((S.batalha || {}).ativa) { aviso('Termine a batalha primeiro.'); break; }
      if (S.recuo) { aviso('Aguarde o recuo de ' + NOMES[S.recuo.lado] + '.'); break; }
      if (S.perda) { aviso('Primeiro escolha a unidade perdida (painel embaixo do mapa).'); break; }
      // teias: quem entrou perde 1 unidade de força 1 ou 2, à escolha; só unidades de força 3+ rasgam a teia
      const pre = {}; const rasgos = [];
      for (const r of REG()) {
        const td = teiaDe(r.id); if (!td || td === l) continue;
        const entraram = Object.keys(S.marcha || {}).filter((pid) => S.pecas[pid] && S.pecas[pid].dono === l && regiaoDe(S.pecas[pid]) === r.id && S.marcha[pid] !== r.id);
        if (!entraram.length) continue;
        if (pecasEm(r.id).some(([, p]) => p.dono === l && forcaDe(p) <= 2)) { await mudar({ perda: { regiao: r.id, lado: l, forca: 2, teia: true, motivo: 'teia de ' + NOMES[td] } }, quem() + ' entrou na teia de ' + NOMES[td] + ' na região ' + r.id + ': escolha 1 unidade de força 1 ou 2 que fica presa.'); return; }
        pre['teias.r' + r.id] = APAGAR; rasgos.push(r.id);
      }
      if (rasgos.length) await mudar(pre, 'Unidades grandes de ' + quem() + ' rasgaram a teia na região ' + rasgos.join(', ') + ' sem perder ninguém.');
      const cont = disputadas(l);
      if (cont.length) { const r = iniciarBatalha(cont[0], l); if (!r) break; r[0].marchaBat = true; await mudar(r[0], 'Marcha de ' + quem() + ': ' + r[1] + (cont.length > 1 ? ' Depois ainda há batalha em ' + cont.slice(1).join(', ') + '.' : '')); break; }
      const patch = {}; let msg = quem() + ' marchou.';
      let nt = teiasDe(l); const postas = [];
      tecelasArmam(l).forEach((rr) => { patch['teias.r' + rr] = l; postas.push(rr); });
      if (postas.length) msg += ' Tecelã: teia na região ' + postas.join(', ') + '.';
      if (est() === 3) { if ((j.reserva || 0) < 1) { aviso('No inverno, marchar custa 1 Vida.'); break; } patch['jog.' + l + '.reserva'] = j.reserva - 1; msg += ' Escassez: −1 Vida.'; }
      fimDeTurno(patch, l);
      await mudar(patch, msg); break;
    }
    case 'acao-nacao': {
      const rid = Number(d.r); if (!rid) break;
      const custo = N.acao.nome === 'Tecer' && tem(l, 'sedafarta') ? 0 : N.acao.custo;
      if ((j.reserva || 0) < custo) { aviso('Vida insuficiente para ' + N.acao.nome + '.'); break; }
      const patch = fimDeTurno({ ['jog.' + l + '.reserva']: j.reserva - custo }, l); let msg = quem() + ' usou ' + N.acao.nome + ' na região ' + rid + ' (−' + custo + ' Vida)';
      if (N.acao.nome === 'Pastorear') {
        if (!alvosAcao(l).includes(rid)) { aviso('Pastorear só vale numa região sua, sem inimigos, com ' + (tem(l, 'pastolargo') ? 'até 2' : 'só 1') + ' de Vida.'); break; }
        patch['jog.' + l + '.reserva'] = (j.reserva || 0) + 1; msg = quem() + ' pastoreou na região ' + rid + ': +1 Vida do banco, sem tirar a ficha.';
      }
      if (N.acao.nome === 'Tecer') {
        if (!alvosAcao(l).includes(rid)) { aviso('Essa região não serve para Tecer (região que você domina ou com unidade sua, sem inimigos nem teia; máximo ' + maxTeias(l) + ' teias).'); break; }
        patch['teias.r' + rid] = l; msg += ': uma teia foi armada.';
      }
      if (N.acao.nome === 'Enxamear') {
        if (vidaR(rid) < 1) { aviso('A região precisa ter Vida.'); break; }
        if (!cabe(l, 2) || !cabeEm(rid, l, 2)) break;
        if (!alvosAcao(l).includes(rid)) { aviso('Essa região não serve para Enxamear.'); break; }
        const v = vidaR(rid) - 1; patch['vida.r' + rid] = v; patch['colhidas.r' + rid] = true; if (!dono(rid)) patch['dominio.r' + rid] = l; spawn(patch, 'larva', l, rid, 2); msg += ': 2 Larvas; a região fica com ' + v + ' de Vida' + (v === 0 ? ' e morre' : '') + '.';
      } else if (N.acao.nome === 'Muda') {
        const alvo = pecasEm(rid).find(([, p]) => p.dono === l && p.t === 'guerreiro'); if (!alvo) { aviso('Não há Guerreiro seu nessa região.'); break; }
        patch['pecas.' + alvo[0]] = APAGAR; patch['pecas.gu' + rnd()] = { t: 'guarda', dono: l, x: alvo[1].x, y: alvo[1].y, mole: true };
        msg += ': um Guerreiro virou Guarda de Coral, com força 0 até o fim da estação.';
      }
      await mudar(patch, msg); break;
    }
    case 'escolher': await loja.atualizarPrivado(cod, uidDe(l), { escolhida: d.c }); await mudar({ ['batalha.escolheu.' + l]: true }, quem() + ' escolheu a carta de combate.'); break;
    case 'recuperar': if (!j.recupera || j.recupera.menos === d.c) { aviso('Só quem acabou de perder recupera 1 carta, e não a jogada na batalha.'); break; }
      await mudar({ ['jog.' + l + '.usadas.' + d.c]: APAGAR, ['jog.' + l + '.recupera']: APAGAR }, quem() + ' recuperou ' + G.nacoes[l].cartas.find((c) => c.id === d.c).nome + '.'); break;
    case 'bat-iniciar': {
      if (S.recuo) { aviso('Termine o recuo da batalha anterior.'); break; }
      const r = iniciarBatalha(Number($('#bat-reg').value), $('#bat-atk').value); if (!r) break;
      await mudar(r[0], r[1]); break;
    }
    case 'perda-escolher': {
      const pd = S.perda; const p = pd && S.pecas[d.id]; if (!p || p.dono !== pd.lado) break;
      const patch = { ['pecas.' + d.id]: APAGAR, perda: APAGAR };
      if (pd.teia) { patch['teias.r' + pd.regiao] = APAGAR; patch['pegos.r' + pd.regiao] = true; }
      await mudar(patch, NOMES[pd.lado] + ' perdeu ' + rotulo(p) + ' (' + pd.motivo + ')' + (pd.teia ? '; a teia se desfez' : '') + '.'); break;
    }
    case 'recuo-tirar': {
      const rc = S.recuo; if (!rc || !S.pecas[d.id]) break;
      if (rc.larvas > 0 && unidadesDe(rc.para) < limiteDe(rc.para)) {
        await mudar({ ['pecas.' + d.id + '.t']: 'larva', ['pecas.' + d.id + '.dono']: rc.para, ['pecas.' + d.id + '.mole']: APAGAR, 'recuo.tirar': Math.max(0, rc.tirar - 1), 'recuo.larvas': rc.larvas - 1 }, NOMES[rc.lado] + ' perdeu ' + rotulo(S.pecas[d.id]) + ', que virou Larva de ' + NOMES[rc.para] + '.'); break;
      }
      await mudar({ ['pecas.' + d.id]: APAGAR, 'recuo.tirar': Math.max(0, rc.tirar - 1) }, NOMES[rc.lado] + ' tirou ' + rotulo(S.pecas[d.id]) + ' (perda da batalha).'); break;
    }
    case 'recuo-ir': {
      const rc = S.recuo; if (!rc) break; const destino = Number(d.r); const patch = { recuo: APAGAR };
      const resto = pecasEm(rc.regiao).filter(([, p]) => p.dono === rc.lado);
      if (destino) { const c = centro(destino); const ja = unidadesEm(destino).length; resto.forEach(([id], i) => { const sl = SLOTS[(ja + i) % SLOTS.length]; patch['pecas.' + id + '.x'] = c.x + sl[0]; patch['pecas.' + id + '.y'] = c.y + sl[1]; }); }
      else resto.forEach(([id]) => { patch['pecas.' + id] = APAGAR; });
      await mudar(patch, NOMES[rc.lado] + (destino ? ' recuou ' + resto.length + ' unidade(s) para a região ' + destino + '.' : ' não tinha para onde recuar: ' + resto.length + ' unidade(s) saíram do mapa.')); break;
    }
    case 'evoluir': {
      const ad = (N.adaptacoes || []).find((x) => x.id === d.id); if (!ad || tem(l, ad.id)) break;
      if ((N.adaptacoes || []).some((x) => tem(l, x.id))) { aviso('Cada nação escolhe só 1 Adaptação por partida.'); break; }
      if ((j.reserva || 0) < ad.custo) { aviso('Vida insuficiente para ' + ad.nome + '.'); break; }
      await mudar(fimDeTurno({ ['jog.' + l + '.reserva']: j.reserva - ad.custo, ['jog.' + l + '.adapt.' + ad.id]: true }, l), quem() + ' evoluiu: ' + ad.nome + ' (−' + ad.custo + ' Vida). ' + ad.texto); break;
    }
    case 'nasce': recrutaEm = Number(d.r); renderPainel(); break;
    case 'livre': livre = !livre; renderLivre(); renderPainel(); break;
    case 'dom-limpar': await mudar({ ['dominio.r' + d.r]: APAGAR }, quem() + ' tirou o domínio da região ' + d.r + ' (correção).'); break;
    case 'bat-revelar': await mudar({ 'batalha.revelar': true }, quem() + ' revelou as cartas.'); break;
    case 'bat-fim': {
      if (S.perda) { aviso('Primeiro escolha a unidade perdida.'); break; }
      const b = S.batalha; const atkV = d.v === 'atk'; const venceu = atkV ? b.atacante : b.defensor; const perdeu = atkV ? b.defensor : b.atacante;
      const R = regiao(b.regiao); const capital = !!R.capital; const mostrou = b.mostrou || {};
      const rugiu = (x) => mostrou[x === b.atacante ? b.defensor : b.atacante] === 'm3';
      const cv = rugiu(venceu) ? '' : (mostrou[venceu] || ''); const cp = rugiu(perdeu) ? '' : (mostrou[perdeu] || ''); const rc = rugiu('neutro') ? '' : (mostrou.neutro || '');
      const vidaAntes = vidaR(b.regiao); let vida = vidaAntes; if (!capital) vida = Math.max(0, vida - 1);
      const patch = { batalha: { ativa: false } }; const notas = [];
      const res = (l) => ((S.jog[l] || {}).reserva || 0);
      const delta = {}; const add = (l, n) => { if (G.nacoes[l]) delta[l] = (delta[l] || 0) + n; };
      let msg = NOMES[venceu] + ' venceu a batalha na região ' + b.regiao + '.';
      if (b.defensor === 'neutro') {
        const reb = pecasEm(b.regiao).filter(([, p]) => p.dono === 'neutro');
        if (atkV) {
          let saque = reb.some(([, p]) => p.t === 'chefe') ? G.saqueChefe : G.saqueRebelde;
          if (rc === 'r7') saque = Math.max(saque, 3);
          if (rc === 'r10') {
            saque = 0; const vz = vizinhos(b.regiao).filter((id) => !regiao(id).capital && !unidadesEm(id).length);
            if (vz.length) { const alvo = vz[Math.floor(Math.random() * vz.length)]; const c = centro(alvo); reb.forEach(([id], i) => { const sl = SLOTS[i % SLOTS.length]; patch['pecas.' + id + '.x'] = c.x + sl[0]; patch['pecas.' + id + '.y'] = c.y + sl[1]; }); notas.push('Fuga pelos Esgotos: os Rebeldes fugiram para a região ' + alvo + ', sem saque'); }
            else { reb.forEach(([id]) => { patch['pecas.' + id] = APAGAR; }); notas.push('Fuga pelos Esgotos: sem saque; não havia vizinha livre, e os Rebeldes saem do mapa'); }
          } else {
            let resto = reb;
            if (rc === 'r9') { const des = reb.find(([, p]) => p.t === 'rebelde'); if (des && unidadesDe(b.atacante) < limiteDe(b.atacante)) { patch['pecas.' + des[0] + '.t'] = 'recruta'; patch['pecas.' + des[0] + '.dono'] = b.atacante; resto = reb.filter((x) => x !== des); notas.push('Desertores: 1 Rebelde virou Recruta de ' + NOMES[b.atacante]); } }
            resto.forEach(([id]) => { patch['pecas.' + id] = APAGAR; });
            notas.push('os Rebeldes saem do mapa');
          }
          if (saque) { add(b.atacante, saque); msg += ' Saque do acampamento: +' + saque + ' Vida para ' + NOMES[b.atacante] + '.'; }
        } else {
          let perda = G.perdaRebelde; if (rc === 'r6') perda += 1;
          const p = Math.min(perda, res(b.atacante)); add(b.atacante, -p); msg += ' ' + NOMES[b.atacante] + ' perde ' + p + ' Vida para os Rebeldes.';
        }
      } else if (b.vazia && !(atkV && capital)) {
        msg += ' A região estava sem unidades: sem vitória do banco nem pilhagem.';
      } else if (b.vazia) {
        const q = Math.min(res(perdeu), Math.max(G.pilhagemAtacante, Math.ceil(res(perdeu) * G.saqueCapital))); if (q > 0) { add(perdeu, -q); add(venceu, q); } msg += ' Capital invadida! Saque: ' + q + ' Vida de ' + NOMES[perdeu] + ' para ' + NOMES[venceu] + '.';
      } else {
        add(venceu, G.vitoriaBanco); msg += ' Vitória: +' + G.vitoriaBanco + ' Vida do banco.';
        let quanto = Math.min((atkV ? G.pilhagemAtacante : G.pilhagemDefensor) + (cv === 'm4' ? 1 : 0), res(perdeu));
        if (atkV && capital) { quanto = Math.max(quanto, Math.ceil(res(perdeu) * G.saqueCapital)); msg += ' Capital invadida!'; }
        if (quanto > 0) { add(perdeu, -quanto); add(venceu, quanto); msg += ' Pilhagem: ' + quanto + ' Vida de ' + NOMES[perdeu] + ' para ' + NOMES[venceu] + '.'; }
      }
      // cartas das nações com efeito depois da batalha
      if (cv === 'i3' && !capital && vida > 0) { vida -= 1; add(venceu, 1); notas.push('Devorar: mais 1 de Vida da região foi para a reserva de ' + NOMES[venceu]); }
      if (cv === 'c3' && venceu === b.defensor && !capital) { vida = Math.min(G.vidaMax, vida + 1); notas.push('Recife Vivo: a região ganhou +1 de Vida'); }
      if (cv === 'i1' && (capital || vida > 0)) { if (minhasEm(b.regiao, venceu) + 2 <= limiteRegiao(b.regiao, venceu) && unidadesDe(venceu) + 2 <= limiteDe(venceu)) { spawn(patch, 'larva', venceu, b.regiao, 2); notas.push('Eclosão: 2 Larvas na região'); } else notas.push('Eclosão: sem espaço no limite de unidades'); }
      const semTropa = b.vazia && perdeu === b.defensor;
      if (!capital && vidaAntes > 0) { patch['vida.r' + b.regiao] = vida; msg += ' A região fica com ' + vida + ' de Vida' + (vida === 0 ? ' e morre' : '') + '.'; }
      Object.entries(delta).forEach(([l, n]) => { patch['jog.' + l + '.reserva'] = Math.max(0, res(l) + n); });
      if (G.nacoes[perdeu]) {
        let nu = (perdeu === b.atacante ? (b.vazia ? G.unidadesPerdaVazia : G.unidadesPerdaAtacante) : G.unidadesPerdaDefensor) + (perdeu === b.atacante && rc === 'r2' ? 1 : 0) + (cv === 'c4' && venceu === b.defensor ? 1 : 0) - (cp === 'a2' ? 1 : 0);
        const qt = unidadesEm(b.regiao).filter((p) => p.dono === perdeu).length;
        if (cv === 'a3') nu = qt;
        const elef = perdeu === b.defensor && !b.vazia ? pecasEm(b.regiao).find(([, p]) => p.dono === perdeu && p.t === 'elefante') : null;
        if (elef && cv !== 'a3') { nu = 0; notas.push('Elefante Matriarca: nenhuma unidade de ' + NOMES[perdeu] + ' sai, todas recuam'); }
        const nLarva = G.nacoes[venceu] ? Math.min((cv === 'i4' ? 1 : 0) + (unidadesEm(b.regiao).some((p) => p.dono === venceu && p.t === 'vespa') ? 1 : 0), Math.min(nu, qt)) : 0;
        nu = Math.max(0, nu);
        if (qt) { patch.recuo = { regiao: b.regiao, lado: perdeu, tirar: Math.min(nu, qt), larvas: nLarva, para: venceu, qualquer: cp === 'a2' }; notas.push(NOMES[perdeu] + (Math.min(nu, qt) === 0 ? ' não perde unidade' : ' tira ' + Math.min(nu, qt) + (Math.min(nu, qt) > 1 ? ' unidades' : ' unidade')) + (nLarva ? ' (' + nLarva + ' vira' + (nLarva > 1 ? 'm Larvas' : ' Larva') + ' de ' + NOMES[venceu] + ')' : '') + ' e recua o resto pelo painel de recuo'); }
        if (unidadesEm(b.regiao).some((p) => p.dono === venceu && p.t === 'escorpiao')) notas.push('Escorpião: ' + NOMES[perdeu] + ' não recupera carta');
        else { patch['jog.' + perdeu + '.recupera'] = { menos: cp || '' }; notas.push(NOMES[perdeu] + ' pode recuperar 1 carta usada' + (cp ? ', menos a desta batalha' : '')); }
      }
      if (capital && atkV && G.nacoes[venceu]) { patch['invasao.' + R.capital] = venceu; notas.push('a capital de ' + NOMES[R.capital] + ' está ocupada: sem Tributo, e as unidades novas nascem numa vizinha dominada, até ela ser retomada'); }
      if (!capital && G.nacoes[venceu] && dono(b.regiao) !== venceu) { patch['dominio.r' + b.regiao] = venceu; notas.push('a região passa a ser de ' + NOMES[venceu]); }
      if (notas.length) msg += ' ' + notas.map((n) => n[0].toUpperCase() + n.slice(1)).join('. ') + '.';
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
  if (x.recupera) REG().forEach((r) => { if (!r.capital) { const v = vidaR(r.id); const extra = r.terreno === 'agua' && dono(r.id) && tem(dono(r.id), 'mareviva') ? 1 : 0; if (v > 0) patch['vida.r' + r.id] = Math.min(G.vidaMax, v + 1 + extra); } });
  LUGARES.forEach((l) => { patch['jog.' + l + '.turnos'] = 0; });
  const trib = []; LUGARES.forEach((l) => { const t = tributoPrevisto(l); if (t) { patch['jog.' + l + '.reserva'] = ((S.jog[l] || {}).reserva || 0) + t; trib.push(NOMES[l] + ' +' + t); } });
  patch.colhidas = {}; patch.marcha = {};
  let moles = 0; Object.entries(S.pecas || {}).forEach(([id, p]) => { if (p.mole) { patch['pecas.' + id + '.mole'] = APAGAR; moles++; } });
  const notas = [];
  if (e < 3 && S.rebeldes) {
    const atac = (S.rebeldes || {}).atacados || {};
    REG().forEach((r) => {
      const rb = rebeldesEm(r.id); if (!rb.length || atac['r' + r.id] || dono(r.id)) return;
      const comuns = rb.filter((p) => p.t === 'rebelde').length; const temChefe = rb.some((p) => p.t === 'chefe');
      if (comuns < G.rebeldesMax) { spawn(patch, 'rebelde', 'neutro', r.id); notas.push('o acampamento da região ' + r.id + ' cresceu'); }
      else if (!temChefe && rb.length < 4) { spawn(patch, 'chefe', 'neutro', r.id); notas.push('um Chefe Rebelde chegou à região ' + r.id); }
    });
    const livres = REG().filter((r) => !r.capital && !dono(r.id) && (patch['vida.r' + r.id] ?? vidaR(r.id)) > 0 && !unidadesEm(r.id).length);
    if (livres.length) {
      const maxV = Math.max(...livres.map((r) => patch['vida.r' + r.id] ?? vidaR(r.id)));
      const top = livres.filter((r) => (patch['vida.r' + r.id] ?? vidaR(r.id)) === maxV); const alvo = top[Math.floor(Math.random() * top.length)];
      spawn(patch, 'rebelde', 'neutro', alvo.id, G.novoAcampamento); notas.push('surgiu um acampamento na região ' + alvo.id);
    }
    patch['rebeldes.atacados'] = {};
  }
  let vm = REG().filter((r) => !r.capital).reduce((s, r) => s + (patch['vida.r' + r.id] ?? vidaR(r.id)), 0);
  const morreu = vm <= limiteMundo();
  const acabou = e >= 3 || morreu;
  if (!acabou) patch.estacao = e + 1; else patch.fim = true;
  let msg = `Fim d${x.art} ${x.nome.toLowerCase()}${x.recupera ? ': +1 de Vida em cada região viva' : ''}.` + (trib.length ? ' Tributo: ' + trib.join(', ') + '.' : '');
  if (acabou) {
    const jog = JSON.parse(JSON.stringify(S.jog)); LUGARES.forEach((l) => { const k = 'jog.' + l + '.reserva'; if (k in patch) jog[l].reserva = patch[k]; });
    S = Object.assign({}, S, { jog, vida: Object.assign({}, S.vida, Object.fromEntries(Object.entries(patch).filter(([k]) => k.startsWith('vida.')).map(([k, v]) => [k.slice(5), v]))) });
    msg += (morreu && e < 3 ? ' O mundo morreu (Vida do mapa ' + vm + ').' : '') + ' Fim do jogo! ' + LUGARES.map((l) => NOMES[l] + ' ' + pontos(l)).join(' · ') + '.';
  }
  if (moles && !acabou) msg += ' A muda terminou: as Guardas de Coral têm força 3.';
  if (!acabou) msg += (notas.length ? ' Rebeldes: ' + notas.join('; ') + '.' : '') + ' Começa ' + (G.estacoes[e + 1].art === 'a' ? 'a ' : 'o ') + G.estacoes[e + 1].nome.toLowerCase() + ' (' + G.estacoes[e + 1].evento + ': ' + G.estacoes[e + 1].efeito + ')';
  await mudar(patch, msg);
}

// ---------- ligação ----------
document.addEventListener('change', (ev) => {
  if (ev.target.id === 'bat-reg') batSel.r = Number(ev.target.value);
  if (ev.target.id === 'bat-atk') batSel.atk = ev.target.value;
});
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
if (qs.get('local')) { (async () => { if (await iniciarLoja('local')) { if (await loja.existe('LOCAL8')) entrar('LOCAL8'); else criar('local'); } })(); }
else if (qs.get('mesa')) { $('#cod-entrar').value = qs.get('mesa'); entrarCodigo(); }

import { lojaLocal, lojaFirebase, APAGAR } from './store.js';
import { gerarMapa, geometria } from './mapa.js?v=30';
import { ficha, folha, icone, glifo, ESTACAO, fundoTerreno, fundoCapital, arteCarta, marcaTeia, marcaMaldicao } from './arte.js?v=30';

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
const agua = (rid) => { const r = regiao(rid); return !!r && r.terreno === 'agua'; };
const forcaDe = (p) => { if (p.mole) return tem(p.dono, 'exoesqueleto') ? 1 : 0; let f = (TIPOS[p.t] || {}).forca || 0; if (p.t === 'tubarao' && !agua(regiaoDe(p))) f = 1; return f; };
const oponenteDe = (b, l) => (l === b.atacante ? b.defensor : b.atacante);
const cartaAtiva = (b, l, id) => { const m = b.mostrou || {}; return m[l] === id && m[oponenteDe(b, l)] !== 'm3'; };
// unidades que efeitos não tiram (Droide) e que nunca são tiradas (Polvo)
const imuneEfeito = (p) => p.t === 'droide' || p.t === 'polvo';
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
const aguasDesova = (l) => (tem(l, 'desova') ? REG().filter((r) => r.terreno === 'agua' && !r.capital && dono(r.id) === l && !inimigosEm(r.id, l).length).map((r) => r.id) : []);
const ondeNasce = (l) => { if (aguasDesova(l).includes(recrutaEm)) return recrutaEm; if (!capitalOcupada(l)) return capitalDe(l); const ps = portas(l); return ps.includes(recrutaEm) ? recrutaEm : (ps[0] || 0); };
const custoU = (l, u) => (est() === 1 && tem(l, 'ovossol') ? Math.max(1, u.custo - 1) : u.custo);
// quanto cada região rende ao Colher (Máquinas não tiram ficha; Contaminação colhe terra morta)
const rendeColher = (l, id) => { const N = G.nacoes[l]; const v = vidaR(id); if (v > 0) return Math.min(N.colheita, v); return N.contaminacao ? (tem(l, 'terraarrasada') ? 2 : N.contaminacao) : 0; };
const temNoMapa = (l, t) => Object.values(S.pecas || {}).some((p) => p.dono === l && p.t === t);
const travadaAnciao = (l, id) => { const q = (S.maldicoes || {})['r' + id]; return !!q && q !== l && temNoMapa(q, 'tartus'); };
const colhiveis = (l) => controladas(l).filter((id) => !regiao(id).capital && rendeColher(l, id) > 0 && !travadaAnciao(l, id));
const custoAcao = (l) => { const N = G.nacoes[l]; const nm = N.acao.nome; const t = (x) => tem(l, x);
  if ((nm === 'Tecer' && t('sedafarta')) || (nm === 'Chamar a Chuva' && t('chuvafarta')) || (nm === 'Desembarque' && t('baseavancada')) || (nm === 'Mutar' && t('simbiose'))) return 0;
  if (nm === 'Controle Mental' && t('mentecoletiva')) return 1;
  return N.acao.custo; };
const maxRio = (l) => (tem(l, 'riocheio') ? 5 : 3);
const rioUsados = (l) => Object.entries(S.marcha || {}).filter(([id, o]) => { const p = S.pecas[id]; return p && p.dono === l && agua(o) && agua(regiaoDe(p)) && !vizinhos(o).includes(regiaoDe(p)) && regiaoDe(p) !== o; }).length;
let ctrlSel = '';
// limite por região: 4, ou 6 na própria capital
const limiteRegiao = (rid, l) => (regiao(rid) && regiao(rid).capital === l ? G.limiteCapital : G.limiteRegiao);
const nUn = (n) => n + (n === 1 ? ' unidade' : ' unidades');
const minhasEm = (rid, l) => unidadesEm(rid).filter((p) => p.dono === l).length;
function cabeEm(rid, l, n) { const lim = limiteRegiao(rid, l); if (minhasEm(rid, l) + n <= lim) return true; aviso('A região ' + rid + ' já tem ' + minhasEm(rid, l) + ' unidades de ' + NOMES[l] + ' (limite ' + lim + (lim === G.limiteCapital ? ' na capital' : '') + '). Tire alguém de lá antes.'); return false; }
const capitalOcupada = (l) => { const c = capitalDe(l); return !!c && unidadesEm(c).some((p) => p.dono !== l && G.nacoes[p.dono]); };
function tributoPrevisto(l) {
  if (capitalOcupada(l)) return 0;
  const n = dominadas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0 && !(S.colhidas || {})['r' + id] && !(S.maldicoes || {})['r' + id] && !inimigosEm(id, l).length).length;
  const merc = dominadas(l).filter((id) => localDe(id) === 'mercado' && !inimigosEm(id, l).length).length;
  return Math.min(n, G.tetoTributo) + merc;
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
const pontosObjetivos = (l) => (S.objPts || {})[l] || 0;
const pontosLocais = (l) => dominadas(l).filter((id) => localDe(id) === 'santuario').length * (G.pontosSantuario || 0);
const pontosDominio = (l) => dominadas(l).filter((id) => !regiao(id).capital).length * (G.pontoDominio || 0);
const pontosEvolucao = (l) => (Object.keys((S.jog[l] || {}).adapt || {}).length ? G.pontosAdaptacao : 0);
function pontos(l) {
  const j = S.jog[l] || {};
  return (j.reserva || 0) + dominadas(l).filter((id) => !regiao(id).capital).reduce((s, id) => s + vidaR(id), 0) + pontosEvolucao(l) + pontosDominio(l) + pontosObjetivos(l) + pontosLocais(l);
}
const limiteDe = (l) => G.nacoes[l].limiteUnidades || G.limiteUnidadesPadrao;
const unidadesDe = (l) => Object.values(S.pecas || {}).filter((p) => ehUnidade(p) && p.dono === l).length;
const rebeldesEm = (rid) => unidadesEm(rid).filter((p) => p.dono === 'neutro');
function cabe(l, n) { if (unidadesDe(l) + n > limiteDe(l)) { aviso(NOMES[l] + ' já tem ' + unidadesDe(l) + ' unidades em campo (limite ' + limiteDe(l) + ').'); return false; } return true; }
const localDe = (rid) => { const r = regiao(rid); return (r && r.local) || ''; };
const LOCAL = Object.fromEntries((G.locais || []).map((x) => [x.id, x]));
const objetivoDa = (e) => { const id = (S.objetivos || {})['e' + e]; return (G.objetivos || []).find((o) => o.id === id) || null; };
const contaEst = (l, k) => ((S.est || {})[l] || {})[k] || 0;
const somaEst = (patch, l, k, n = 1) => { if (!G.nacoes[l]) return; const ch = 'est.' + l + '.' + k; patch[ch] = (patch[ch] ?? contaEst(l, k)) + n; };
function valorObjetivo(id, l) {
  const doms = dominadas(l).filter((r) => !regiao(r).capital); const ter = (t) => doms.filter((r) => t.includes(regiao(r).terreno)).length;
  const caps = LUGARES.filter((x) => x !== l).map(capitalDe).filter(Boolean);
  switch (id) {
    case 'matas': return ter(['floresta']);
    case 'mar': return ter(['agua']);
    case 'pedra': return ter(['cidade']);
    case 'areia': return ter(['deserto', 'ruina']);
    case 'arrasada': return doms.filter((r) => vidaR(r) === 0).length;
    case 'jardim': return doms.reduce((t, r) => t + vidaR(r), 0);
    case 'expansao': return contaEst(l, 'novas');
    case 'sangue': return contaEst(l, 'vit');
    case 'cacada': return contaEst(l, 'vitReb');
    case 'fronteira': return doms.filter((r) => vizinhos(r).some((v) => dono(v) && dono(v) !== l)).length;
    case 'cerco': return Object.values(S.pecas || {}).filter((p) => p.dono === l && ehUnidade(p) && caps.some((c) => vizinhos(c).includes(regiaoDe(p)))).length;
    case 'hoste': return Object.values(S.pecas || {}).filter((p) => p.dono === l && ehUnidade(p)).reduce((t, p) => t + forcaDe(p), 0);
    case 'pacto': return -contaEst(l, 'colhe');
    default: return 0;
  }
}
const valorObjMostra = (id, l) => (id === 'pacto' ? contaEst(l, 'colhe') + ' colheita' + (contaEst(l, 'colhe') === 1 ? '' : 's') : valorObjetivo(id, l));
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
  const objs = G.objetivos.map((o) => o.id).sort(() => Math.random() - 0.5).slice(0, 4);
  return { v: 8, criado: Date.now(), objetivos: Object.fromEntries(objs.map((id, i) => ['e' + i, id])), objPts: {}, est: {}, dominio: {}, colhidas: {}, teias: {}, pegos: {}, lugares: Object.fromEntries(LUGARES.map((l) => [l, ''])), estacao: 0, fim: false, vida, pecas, jog,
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
  try { localStorage.setItem('guerra-ultima', loja.modo === 'local' ? 'local' : c); } catch (e) { /* sem armazenamento */ }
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
  meuLugar = lugar; selColher = new Set(); document.body.dataset.lugar = lugar;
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
  if (S.perda && lugaresQuePosso().includes(S.perda.lado) && !pecasEm(S.perda.regiao).some(([, p]) => p.dono === S.perda.lado && !imuneEfeito(p) && (S.perda.exata ? forcaDe(p) === S.perda.forca : forcaDe(p) <= S.perda.forca))) lim.perda = APAGAR;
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
  if (b.ativa && b.revelar && !b.artilharia && !S.perda && participantes(b).every((x) => (b.mostrou || {})[x])) {
    const hx = participantes(b).find((x) => cartaAtiva(b, x, 'h3'));
    if (hx && lugaresQuePosso().includes(hx)) {
      const op = oponenteDe(b, hx); const ops = pecasEm(b.regiao).filter(([, p]) => p.dono === op && forcaDe(p) === 1 && !imuneEfeito(p));
      const pr = { 'batalha.artilharia': true };
      if (ops.length && G.nacoes[op]) pr.perda = { regiao: b.regiao, lado: op, forca: 1, exata: true, motivo: 'Artilharia' }; else if (ops.length) pr['pecas.' + ops[0][0]] = APAGAR;
      await mudar(pr, ops.length ? 'Artilharia de ' + NOMES[hx] + ': ' + NOMES[op] + ' perde 1 unidade de força 1 antes da conta.' : 'Artilharia de ' + NOMES[hx] + ': nenhum alvo de força 1.'); return;
    }
  }
  if (b.ativa && b.revelar) {
    for (const l of lugaresQuePosso()) {
      if (!participantes(b).includes(l) || (b.mostrou && b.mostrou[l])) continue;
      const pv = await loja.lerPrivado(cod, uidDe(l)); if (!pv || !pv.escolhida) continue;
      const id = pv.escolhida; const usadas = Object.assign({}, (S.jog[l] || {}).usadas, { [id]: true });
      const todas = G.nacoes[l].cartas.every((c) => usadas[c.id]);
      await loja.atualizarPrivado(cod, uidDe(l), { escolhida: '' });
      await mudar(Object.assign({ ['batalha.mostrou.' + l]: id, ['jog.' + l + '.usadas']: todas ? {} : usadas }, todas ? { ['jog.' + l + '.recupera']: APAGAR } : {}), todas ? NOMES[l] + ' usou as 5 cartas: todas voltam para a mão.' : null);
    }
  }
}

// ---------- desenho ----------
// lembrete para quem perdeu: recuperar 1 carta usada (menos a da batalha)
function htmlLembreteCarta(l) {
  const rc = (S.jog[l] || {}).recupera; if (!rc) return '';
  const ops = G.nacoes[l].cartas.filter((c) => ((S.jog[l] || {}).usadas || {})[c.id] && c.id !== rc.menos);
  if (!ops.length) return '';
  return `<div class="lembrete"><strong>Você perdeu a batalha: recupere 1 carta.</strong> Vale até o fim do seu próximo turno.
    <div class="marcs">${ops.map((c) => `<button class="marc" data-acao="recuperar" data-c="${c.id}"><b>${c.valor}</b> ${esc(c.nome)}</button>`).join('')}<button class="marc" data-acao="dispensar-carta">Dispensar</button></div></div>`;
}
function renderInfo() {
  const el = $('#info'); if (!el) return;
  if (!meuLugar) { el.innerHTML = ''; return; }
  const l = meuLugar; const j = S.jog[l] || {};
  el.innerHTML = htmlLembreteCarta(l) + htmlResumo(l) + htmlNacao(l) + `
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
  const maxP = Math.max(1, ...LUGARES.map(pontos)); const ini = S.mapa.vidaInicial || vm;
  $('#est-efeito').innerHTML = `<div class="placar">${LUGARES.map((l) => `<div class="pl-linha"><span class="pl-nome" style="color:${G.nacoes[l].cor}">${glifo(l)}${esc(NOMES[l])}</span><div class="pl-barra"><i style="width:${Math.round(pontos(l) / maxP * 100)}%;background:${G.nacoes[l].cor}"></i></div><strong>${pontos(l)}</strong></div>`).join('')}
    <div class="pl-linha mundo"><span class="pl-nome">${folha(true)}Vida do mapa</span><div class="pl-barra"><i style="width:${Math.min(100, Math.round(vm / ini * 100))}%"></i><b style="left:${Math.round(lim / ini * 100)}%" title="o mundo morre aqui"></b></div><strong>${vm}</strong></div></div>
    <span>O mundo morre com ${lim} ou menos (marca vermelha) · <strong>Fim da estação:</strong> ${esc(x.fim)}</span>${htmlObjetivo()}`;
  const v = S.fim ? null : daVez();
  const rv = $('#reserva-topo'); if (rv) rv.classList.toggle('pisca', !!(meuLugar && htmlLembreteCarta(meuLugar)));
  if (rv) rv.innerHTML = meuLugar ? `${folha(true)}<span>Sua reserva</span><strong>${(S.jog[meuLugar] || {}).reserva || 0}</strong><span>Vida</span>` : '';
  const ut = $('#unid-topo'); if (ut) { const u = meuLugar ? unidadesDe(meuLugar) : 0; const lm = meuLugar ? limiteDe(meuLugar) : 0;
    ut.classList.toggle('cheio', !!meuLugar && u >= lm); ut.innerHTML = meuLugar ? `<span>Unidades</span><strong>${u}<small>/${lm}</small></strong><i class="u-barra"><b style="width:${lm ? Math.min(100, Math.round(u / lm * 100)) : 0}%"></b></i>` : ''; }
  document.body.classList.toggle('sua-vez', !!v && v === meuLugar);
  const pronto = !S.fim && !v && !(S.batalha || {}).ativa && !S.recuo && !S.perda;
  const enc = $('#encerrar'); if (enc) { enc.hidden = !pronto; const nm = G.estacoes[S.estacao] || {};
    enc.innerHTML = pronto ? `<div class="enc-caixa"><p>Todos fizeram os turnos ${S.estacao >= 3 ? 'do inverno' : 'desta estação'}.</p><button class="btn enc-btn" data-acao="fim-estacao">${S.estacao >= 3 ? 'Encerrar o jogo' : 'Encerrar ' + esc((nm.nome || '').toLowerCase())}</button><p class="nota">Fim da estação: Tributo, efeitos e Rebeldes.</p></div>` : ''; }
  $('#vez').innerHTML = S.fim ? '' : v ? `<span class="vez-ficha" style="--cor:${G.nacoes[v].cor}">${glifo(v)}</span>Vez de <strong style="color:${G.nacoes[v].cor}">${esc(NOMES[v])}</strong> · turno ${((S.jog[v] || {}).turnos || 0) + 1} de ${turnosEst()}${v === meuLugar ? ' <b class="sua">SUA VEZ</b>' : ''}`
    : '<strong>Todos fizeram os turnos da estação:</strong> encerre-a.';
  $('#lugar').innerHTML = loja.modo === 'local'
    ? `Jogando como <strong style="color:${G.nacoes[meuLugar || LUGARES[0]].cor}">${esc(quem())}</strong> <button class="btn mini" data-acao="trocar-lugar">Trocar de lado</button>`
    : (meuLugar ? `Você joga com <strong style="color:${G.nacoes[meuLugar].cor}">${esc(quem())}</strong>` : 'Escolha um lado no painel');
}
const nomeTerreno = (t) => ({ agua: 'água', ruina: 'ruína' }[t] || t);
// escala do mapa: encolhe (até 70%) para as três colunas caberem na tela
let escMapa = 1; let vistoRevelar = '';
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
      <div class="hn">${r.id}</div><div class="ht">${esc(r.nome)}</div>${r.local && LOCAL[r.local] ? `<div class="hlocal l-${r.local}" title="${esc(LOCAL[r.local].nome)}: ${esc(LOCAL[r.local].texto)}">${LOCAL[r.local].simbolo} ${esc(LOCAL[r.local].nome)}</div>` : ''}
      <div class="hv">${r.capital ? 'Capital · ' + esc(NOMES[r.capital]) : esc(nomeTerreno(r.terreno))}${G.terrenoDefensivo.includes(r.terreno) && !r.capital ? ' · +1 defesa' : ''}</div>
      <div class="vida" data-vida="${r.id}"></div><div class="dom" data-dom="${r.id}"></div><div class="teia" data-teia="${r.id}"></div><div class="maldicao" data-mald="${r.id}"></div>
      <svg class="borda" viewBox="0 0 196 170" aria-hidden="true"><polygon points="49,4 147,4 192,85 147,166 49,166 4,85"/></svg>
      <svg class="rachas" viewBox="0 0 196 170" aria-hidden="true"><path d="M60 30l14 22-8 14 18 20-6 16M140 40l-10 18 12 12-14 22M90 120l12 8 4 18M40 100l16-6 6 14"/></svg></div>`).join('') + '<div id="tinta-estacao"></div><svg id="rastro" aria-hidden="true"></svg><div id="pecas"></div>';
    REG().forEach((r) => { const el = mapa.querySelector(`.hex[data-r="${r.id}"]`); el.style.backgroundImage = r.capital ? fundoCapital(r.capital, G.nacoes[r.capital].cor, r.terreno, r.id) : fundoTerreno(r.terreno, r.id); });
    mapa.dataset.pronto = chave;
  }
  aplicarEscala();
  // estação no mapa
  mapa.dataset.est = S.fim ? '' : String(est());
  // batalha no mapa
  REG().forEach((r) => { const hx = mapa.querySelector(`.hex[data-r="${r.id}"]`); if (hx) hx.classList.toggle('em-batalha', !!((S.batalha || {}).ativa && S.batalha.regiao === r.id)); });
  // rastro da marcha deste turno
  const ras = $('#rastro'); if (ras) { ras.setAttribute('viewBox', `0 0 ${S.mapa.largura} ${S.mapa.altura}`); ras.style.width = S.mapa.largura + 'px'; ras.style.height = S.mapa.altura + 'px';
    ras.innerHTML = '<defs>' + LUGARES.map((l) => `<marker id="seta-${l}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${G.nacoes[l].cor}"/></marker>`).join('') + '</defs>'
      + Object.entries(S.marcha || {}).map(([pid, o]) => { const p = S.pecas[pid]; const r0 = regiao(o); if (!p || !r0 || !G.nacoes[p.dono]) return ''; const c = centroR(r0);
        return `<line x1="${c.x}" y1="${c.y}" x2="${p.x}" y2="${p.y}" stroke="${G.nacoes[p.dono].cor}" stroke-width="4" stroke-dasharray="8 6" opacity=".8" marker-end="url(#seta-${p.dono})"/>`; }).join(''); }
  REG().forEach((r) => {
    const tt = teiaDe(r.id); const te = mapa.querySelector(`[data-teia="${r.id}"]`);
    if (te && te.dataset.t !== tt) { te.dataset.t = tt; te.innerHTML = tt ? marcaTeia(G.nacoes[tt].cor) : ''; te.title = tt ? 'Teia de ' + NOMES[tt] : ''; }
    const md = (S.maldicoes || {})['r' + r.id] || ''; const me = mapa.querySelector(`[data-mald="${r.id}"]`);
    if (me && me.dataset.m !== md) { me.dataset.m = md; me.innerHTML = md ? marcaMaldicao() : ''; me.title = md ? 'Maldição de ' + NOMES[md] + ': perde ' + (tem(md, 'peconha') ? 2 : 1) + ' de Vida no fim da estação' : ''; }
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
  if (S.fim && !livre) { aviso('O jogo acabou: as peças ficam onde estão (ligue "Mover livre" para mexer mesmo assim).'); return; }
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
        const voo = G.nacoes[pp.dono].voo ? (tem(pp.dono, 'termicas') ? 3 : G.nacoes[pp.dono].voo) : 0;
        const rapida = localDe(orig) === 'passagem' || (pp.t === 'vespa' && tem(pp.dono, 'asas')) || pp.t === 'hibrido' || (tem(pp.dono, 'correnteza') && regiao(orig) && regiao(orig).terreno === 'agua') || (tem(pp.dono, 'migracao') && juntas >= 3);
        const passos = voo || (G.passosMarcha || 1) + (rapida ? 1 : 0);
        if (!(S.marcha || {})[pid] && pp.novo && pp.novo === chaveTurno(pp.dono)) { aviso('Unidade que nasceu neste turno ainda não anda.'); renderMapa(); return; }
        const veta = (v) => (pp.t === 'mecha' && regiao(v).terreno === 'floresta') || (pp.t === 'kraken' && !agua(v) && !(tem(pp.dono, 'ventosas') && vizinhos(v).some(agua)));
        if (destino !== orig && veta(destino)) { aviso(pp.t === 'mecha' ? 'O Mecha não entra em floresta.' : 'O Kraken só entra em água' + (tem(pp.dono, 'ventosas') ? ' ou em região vizinha da água' : '') + '.'); renderMapa(); return; }
        // de passagem só por regiões onde a unidade poderia parar sem batalha: sem inimigos, sem teia alheia e não viva de outra nação (o Voo passa por cima de tudo)
        const passa = (v) => !veta(v) && (voo || (!inimigosEm(v, pp.dono).length && !(teiaDe(v) && teiaDe(v) !== pp.dono) && !(dono(v) && dono(v) !== pp.dono && (regiao(v).capital || vidaR(v) > 0))));
        const alcance = new Set(vizinhos(orig)); let borda = [...alcance];
        for (let k = 1; k < passos; k++) { const nova = []; borda.filter(passa).forEach((v) => vizinhos(v).forEach((w) => { if (!alcance.has(w)) { alcance.add(w); nova.push(w); } })); borda = nova; }
        const rio = (S.jog[pp.dono] || {}).rio && agua(orig) && agua(destino) && destino !== orig && !vizinhos(orig).includes(destino);
        if (rio && !(S.marcha || {})[pid] && rioUsados(pp.dono) >= maxRio(pp.dono)) { aviso('Rio Abaixo: já foram ' + maxRio(pp.dono) + ' unidades neste turno.'); renderMapa(); return; }
        if (orig && destino !== orig && !alcance.has(destino) && !rio) { aviso('A região ' + destino + ' está fora do alcance: ' + (voo ? 'as Aves voam até ' + passos + ' regiões.' : passos > 1 ? 'esta unidade anda até ' + passos + ' regiões, sem atravessar região com inimigo, teia ou território vivo de outra nação.' : 'cada unidade anda 1 região por Marcha (marche de novo na segunda ação para ir mais longe).') + ' (Para corrigir algo, ligue "Mover livre".)'); renderMapa(); return; }
        if (orig && destino !== orig && !((S.marcha || {})[pid]) && pp.dono === daVez()) pm['marcha.' + pid] = orig;
      }
      if (pp && destino && ehUnidade(pp) && pp.dono !== 'neutro') {
        const n = minhasEm(destino, pp.dono) + (regiaoDe(pp) === destino ? 0 : 1);
        if (n > limiteRegiao(destino, pp.dono) && !livre) { aviso('Limite de ' + limiteRegiao(destino, pp.dono) + ' unidades de ' + NOMES[pp.dono] + ' na região ' + destino + '.'); renderMapa(); return; }
        if (inimigosEm(destino, pp.dono).length) batSel = { r: destino, atk: pp.dono };
      }
      if (pp && destino && ehUnidade(pp) && G.nacoes[pp.dono] && !regiao(destino).capital && !inimigosEm(destino, pp.dono).length) {
        const dn = dono(destino);
        if (!dn) { pm['dominio.r' + destino] = pp.dono; if (!livre) { pm['novasDom.r' + destino] = true; somaEst(pm, pp.dono, 'novas'); } msgD = NOMES[pp.dono] + ' dominou a região ' + destino + '.'; }
        else if (dn !== pp.dono && vidaR(destino) === 0) { pm['dominio.r' + destino] = pp.dono; if (!livre) { pm['novasDom.r' + destino] = true; somaEst(pm, pp.dono, 'novas'); } msgD = NOMES[pp.dono] + ' tomou a região morta ' + destino + ' sem resistência.'; }
        else if (dn !== pp.dono) { aviso('A região ' + destino + ' é de ' + NOMES[dn] + '. Ao Concluir Marcha haverá batalha: sem unidades lá, quem defende vale o território (+1, ou +2 no inverno), o apoio e uma carta.'); batSel = { r: destino, atk: pp.dono }; }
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
  const vz = S.fim ? null : daVez(); const espera = !S.fim && !vz && !livre;
  pn.innerHTML = S.fim ? htmlFinal() : espera ? '<h2 class="titulo-col">Ações do turno</h2><div class="aguarda"><p><strong>Todos fizeram os turnos desta estação.</strong></p><p>Use o botão grande sobre o mapa para encerrar a estação. As ações voltam na próxima.</p></div>'
    : '<h2 class="titulo-col">Ações do turno</h2>' + (vz && vz === meuLugar ? `<div class="faixa-vez">SUA VEZ · ação ${Object.keys(feitas(vz)).length + 1} de ${G.acoesPorTurno}</div>` : vz ? `<div class="faixa-espera">Vez de <strong>${esc(NOMES[vz])}</strong>. Você só pode olhar as opções.</div>` : '') + htmlAcoes();
}
function htmlObjetivo() {
  if (S.fim) return ''; const e = S.estacao || 0; const ob = objetivoDa(e); if (!ob) return ''; const prox = objetivoDa(e + 1); const pts = (G.pontosObjetivo || [])[e] || 2;
  return `<div class="objetivo"><span class="ob-rot">Objetivo d${G.estacoes[e].art} ${esc(G.estacoes[e].nome.toLowerCase())} · ${pts} pontos</span>
    <strong>${esc(ob.nome)}</strong> <span>${esc(ob.texto)}</span>
    <span class="ob-placar">${LUGARES.map((l) => `<b style="color:${G.nacoes[l].cor}">${esc(NOMES[l])} ${valorObjMostra(ob.id, l)}</b>`).join(' · ')}</span>
    ${prox ? `<span class="ob-prox">Próximo: <strong>${esc(prox.nome)}</strong> — ${esc(prox.texto)}</span>` : ''}</div>`;
}
function htmlFinal() {
  const vm = vidaMapa();
  const rank = LUGARES.map((l) => { const regs = dominadas(l).filter((id) => !regiao(id).capital && vidaR(id) > 0); const rv = regs.reduce((t, id) => t + vidaR(id), 0);
    return { l, p: pontos(l), res: (S.jog[l] || {}).reserva || 0, rv, regs, dom: dominadas(l).filter((id) => !regiao(id).capital).length }; }).sort((a, b) => b.p - a.p || b.dom - a.dom);
  const topo = rank[0]; const empate = rank[1] && rank[1].p === topo.p && rank[1].dom === topo.dom;
  const motivo = vm <= limiteMundo() ? 'O mundo morreu (Vida do mapa ' + vm + ').' : 'O inverno acabou. Vida do mapa no fim: ' + vm + '.';
  return `<h2 class="titulo-col">Fim do jogo</h2><div class="final">
    <p class="final-venc" style="--cor:${G.nacoes[topo.l].cor}">${empate ? 'Empate' : glifo(topo.l) + '<strong>' + esc(NOMES[topo.l]) + '</strong> vence'}</p>
    <p class="nota">${motivo} Pontos = Vida na reserva + Vida das regiões dominadas + ${G.pontoDominio} por região dominada, viva ou morta (a capital não conta) + objetivos de estação + ${G.pontosAdaptacao} se evoluiu + ${G.pontosSantuario} pelo Santuário. Empate nos pontos: vence quem domina mais regiões.</p>
    <table class="final-tab"><thead><tr><th></th><th>Reserva</th><th>Vida das regiões</th><th>Domínio</th><th>Objetivos</th><th>Evolução e Santuário</th><th>Pontos</th></tr></thead><tbody>
    ${rank.map((x, i) => `<tr style="--cor:${G.nacoes[x.l].cor}"><td><b>${i + 1}º</b> ${esc(NOMES[x.l])}</td><td>${x.res}</td><td title="${x.regs.length ? 'regiões ' + x.regs.join(', ') : 'nenhuma região viva'}">${x.rv} <small>(${x.regs.length})</small></td><td>+${pontosDominio(x.l)} <small>(${x.dom})</small></td><td>${pontosObjetivos(x.l) ? '+' + pontosObjetivos(x.l) : '—'}</td><td>${pontosEvolucao(x.l) + pontosLocais(x.l) ? '+' + (pontosEvolucao(x.l) + pontosLocais(x.l)) : '—'}</td><td><strong>${x.p}</strong></td></tr>`).join('')}
    </tbody></table>
    <p class="nota">As ações ficam travadas. O mapa e o registro continuam aqui para conferir a partida.</p>
    <a class="btn" href="./">Nova mesa</a></div>`;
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
  if (N.acao.nome === 'Amaldiçoar') return REG().filter((r) => !r.capital && dono(r.id) && dono(r.id) !== l && vidaR(r.id) > 0 && !(S.maldicoes || {})['r' + r.id] && vizinhos(r.id).some((v) => dono(v) === l)).map((r) => r.id);
  if (N.acao.nome === 'Chamar a Chuva') return REG().filter((r) => !r.capital && vidaR(r.id) > 0 && vidaR(r.id) < G.vidaMax && ['agua', 'floresta'].includes(r.terreno)).map((r) => r.id);
  if (N.acao.nome === 'Desembarque') return REG().filter((r) => !r.capital && dono(r.id) === l && !inimigosEm(r.id, l).length).map((r) => r.id);
  if (N.acao.nome === 'Mutar') return REG().filter((r) => unidadesEm(r.id).some((p) => p.dono === l && ['recruta', 'guerreiro'].includes(p.t))).map((r) => r.id);
  if (N.acao.nome === 'Controle Mental') { const meus = REG().filter((r) => dono(r.id) === l || unidadesEm(r.id).some((p) => p.dono === l)).map((r) => r.id);
    return REG().filter((r) => !meus.includes(r.id) || unidadesEm(r.id).some((p) => p.dono !== l)).filter((r) => vizinhos(r.id).some((v) => meus.includes(v)) || meus.includes(r.id)).filter((r) => pecasEm(r.id).some(([, p]) => p.dono !== l && G.nacoes[p.dono] && forcaDe(p) === 1 && !imuneEfeito(p))).map((r) => r.id); }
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
    const ops = pe.filter(([, p]) => p.dono === def && forcaDe(p) === 1 && !imuneEfeito(p));
    if (ops.length && G.nacoes[def]) { pb.perda = { regiao: rid, lado: def, forca: 1, exata: true, motivo: 'Tamarutaca' }; extra = ' Tamarutaca: ' + NOMES[def] + ' escolhe 1 unidade de força 1 que sai antes da batalha.'; }
    else if (ops.length) { pb['pecas.' + ops[0][0]] = APAGAR; extra = ' Tamarutaca: ' + rotulo(ops[0][1]) + ' sai antes da batalha.'; }
  }
  for (const [lk, outro] of [[atk, def], [def, atk]]) {
    if (pb.perda || !pe.some(([, p]) => p.dono === lk && p.t === 'kraken')) continue;
    const ops = pe.filter(([k, p]) => p.dono === outro && !imuneEfeito(p) && !pb['pecas.' + k]);
    if (ops.length && G.nacoes[outro]) { pb.perda = { regiao: rid, lado: outro, forca: 99, motivo: 'Kraken' }; extra += ' Kraken: ' + NOMES[outro] + ' escolhe 1 unidade que sai antes da batalha.'; }
    else if (ops.length) { pb['pecas.' + ops[0][0]] = APAGAR; extra += ' Kraken: ' + rotulo(ops[0][1]) + ' sai antes da batalha.'; }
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
  const melhor = colhiveis(l).map((id) => rendeColher(l, id) + (localDe(id) === 'nascente' ? 1 : 0)).sort((a, b) => b - a).slice(0, G.regioesColher[e]).reduce((s, x) => s + x, 0) + (controladas(l).includes(capitalDe(l)) ? (N.capitalColher || 1) : 0);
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
  const topo = S.fim ? 'Fim do jogo.' : t >= turnosEst() ? 'Você já fez todos os turnos desta estação.' : v === l ? `<strong>Sua vez</strong> · turno ${t + 1} de ${turnosEst()}. Faça 2 ações diferentes:` : `Vez de <strong>${esc(NOMES[v] || '—')}</strong>. Seu próximo turno é o ${t + 1} de ${turnosEst()}. Opções:`;
  if (S.fim) return `<div class="resumo" style="--cor:${N.cor}"><p>Fim do jogo: ${pontos(l)} pontos (${r} na reserva + ${pontos(l) - r - pontosEvolucao(l) - pontosDominio(l) - pontosObjetivos(l) - pontosLocais(l)} de Vida das regiões + ${pontosDominio(l)} de domínio${pontosObjetivos(l) ? ' + ' + pontosObjetivos(l) + ' de objetivos' : ''}${pontosEvolucao(l) ? ' + ' + pontosEvolucao(l) + ' da evolução' : ''}${pontosLocais(l) ? ' + ' + pontosLocais(l) + ' do Santuário' : ''}).</p></div>`;
  return `<div class="resumo${v === l ? ' minha' : ''}" style="--cor:${N.cor}"><p>${topo}</p><ul>${linhas.map(([c, ic, nome, txt]) => `<li class="${c}">${ic}<strong>${esc(nome)}</strong><span>${txt}</span></li>`).join('')}</ul>
    <p class="nota">Fim da estação: Tributo de +${tributoPrevisto(l)} (regiões suas vivas que ninguém colheu, teto ${G.tetoTributo}). Batalhar não gasta turno: acontece quando você marcha para onde há inimigos ou para região de outra nação.</p></div>`;
}
function htmlAcoes() {
  const l = meuLugar; const N = G.nacoes[l]; const j = S.jog[l] || {}; const e = est();
  const minhas = colhiveis(l);
  [...selColher].forEach((id) => { if (!minhas.includes(id)) selColher.delete(id); });
  const max = G.regioesColher[e]; const temCapital = controladas(l).includes(capitalDe(l));
  const ganho = [...selColher].reduce((s, id) => s + rendeColher(l, id) + (localDe(id) === 'nascente' ? 1 : 0), 0) + (temCapital ? (N.capitalColher || 1) : 0);
  const f = feitas(l); const fz = (k) => (f[k] ? ' feita' : ''); const selo = (k) => (f[k] ? '<span class="selo-feita">feita neste turno</span>' : '');
  const nf = Object.keys(f).length; const minhaVez = daVez() === l;
  return `
    ${(j.turnos || 0) >= turnosEst() ? '<p class="nota"><strong>Você já fez todos os turnos desta estação.</strong></p>' : ''}
    ${minhaVez ? `<div class="acoes-turno"><span>Ações neste turno: <strong>${nf}/${G.acoesPorTurno}</strong>${nf ? ' · já fez ' + Object.keys(f).map((k) => NOME_ACAO[k]).join(', ') : ''}</span><button class="btn mini sec" data-acao="encerrar-turno">${nf ? 'Encerrar turno' : 'Passar o turno'}</button></div>` : ''}
    <div class="secao${fz('colher')}"><div class="sec-topo"><strong>${icone('colher')}Colher</strong>${selo('colher')}</div>
      <p>Escolha até ${max} regiões onde você tem unidades${N.colheita > 1 ? ' (Praga: 2 fichas de cada)' : ''}${N.maquinas ? ' (Máquinas: a Vida vem do banco, a região não perde ficha)' : ''}${N.contaminacao ? ' (Contaminação: terra morta sua também rende)' : ''}. A capital rende +${N.capitalColher || 1} sozinha. Região colhida não paga Tributo nesta estação.</p>
      <div class="marcs">${minhas.length ? minhas.map((id) => `<button class="marc${selColher.has(id) ? ' tirado sel' : ''}" data-acao="sel-colher" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)} · ${vidaR(id) ? vidaR(id) + ' Vida' : 'morta, +' + rendeColher(l, id)}</button>`).join('') : '<span class="nota">Nenhuma região com unidades suas e Vida fora da capital.</span>'}</div>
      <div class="linha-btn"><button class="btn" data-acao="colher">Colher (+${ganho} Vida)</button></div></div>
    <div class="secao${fz('recrutar')}"><div class="sec-topo"><strong>${icone('recrutar')}Recrutar</strong>${selo('recrutar')}<span class="lim-un${unidadesDe(l) >= limiteDe(l) ? ' cheio' : ''}">unidades em campo ${unidadesDe(l)}/${limiteDe(l)}</span></div>
      ${capitalOcupada(l) ? (portas(l).length ? `<p><strong>Capital ocupada:</strong> as unidades nascem numa vizinha da capital que você domina. Onde:</p><div class="marcs">${portas(l).map((id) => `<button class="marc${ondeNasce(l) === id ? ' sel' : ''}" data-acao="nasce" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}</button>`).join('')}</div>` : '<p><strong>Capital ocupada</strong> e nenhuma vizinha dela é sua: não há onde recrutar.</p>') : '<p>Cada compra paga o custo e põe a unidade na capital. Ela só anda a partir do próximo turno. Limite: 4 unidades por região, 6 na sua capital.</p>'}
      ${aguasDesova(l).length ? `<p><strong>Desova:</strong> nascer em</p><div class="marcs"><button class="marc${ondeNasce(l) === capitalDe(l) ? ' sel' : ''}" data-acao="nasce" data-r="0">capital</button>${aguasDesova(l).map((id) => `<button class="marc${ondeNasce(l) === id ? ' sel' : ''}" data-acao="nasce" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}</button>`).join('')}</div>` : ''}
      <div class="marcs">${G.comuns.concat(N.unidades).map((u) => u.custo ? `<button class="marc" data-acao="comprar" data-t="${u.tipo}"><b>${custoU(l, u)}</b> ${esc(u.nome)} (força ${u.forca})</button>` : '').join('')}
</div>${e === 0 ? '<p class="nota"><strong>Ninhada:</strong> ao clicar em Concluir Recrutar, você ganha 1 Recruta grátis (mesmo sem comprar nada).</p>' : ''}
      <div class="linha-btn"><button class="btn" data-acao="fim-recrutar">Concluir Recrutar (conta 1 ação)</button></div></div>
    <div class="secao"><div class="sec-topo"><strong>${icone('marchar')}Marchar</strong>${f.marchar ? '<span class="selo-livre">pode marchar de novo</span>' : ''}</div>
      <p>Cada unidade anda <strong>1 região</strong>. Marchar é a única ação que pode ser feita <strong>2 vezes no turno</strong>: na segunda, quem acabou de chegar anda de novo. Unidade recrutada neste turno não anda. Arraste quantas quiser e clique em <strong>Concluir Marcha</strong>. Se alguma entrou onde há inimigos ou em região viva de outra nação, a batalha começa sozinha; depois de cada batalha, clique de novo até a marcha terminar. Região morta de outra nação é tomada sem batalha.${e === 3 ? ' <strong>Inverno: marchar custa 1 Vida.</strong>' : ''}</p>
      ${N.unidades.some((u) => u.tipo === 'tecela') && tecelasArmam(l).length ? `<p class="nota"><strong>Tecelãs:</strong> ao concluir, armam teia na região ${tecelasArmam(l).join(', ')}.</p>` : ''}
      <div class="linha-btn"><button class="btn" data-acao="marchar">Concluir Marcha${e === 3 ? ' (−1 Vida)' : ''}</button></div></div>
    <div class="secao propria${N.acao.livre ? (j.hab ? ' feita' : '') : fz('acao')}"><div class="sec-topo"><strong>${glifo(l)}${esc(N.acao.nome)}</strong>${N.acao.livre ? (j.hab ? '<span class="selo-feita">usada neste turno</span>' : '<span class="selo-livre">livre · 1 vez por turno</span>') : selo('acao')}</div>
      <p>${esc(N.acao.texto)}</p>
      ${htmlAcaoNacao(l)}
      <div class="linha-btn">
      ${!livre ? '' : N.unidades.filter((u) => !u.custo).map((u) => `<button class="btn sec" data-acao="gratis" data-t="${u.tipo}">+ ${esc(u.nome)} (por efeito)</button>`).join('')}</div></div>
    <div class="secao${fz('evoluir')}"><div class="sec-topo"><strong>${icone('evoluir')}Evoluir</strong>${selo('evoluir')}</div>
      <p>Escolha <strong>1 Adaptação por partida</strong>: paga em Vida, conta 1 ação e vale até o fim (+2 pontos no fim do jogo).</p>
      <div class="adapts">${(N.adaptacoes || []).map((x) => `<div class="adapt${tem(l, x.id) ? ' tenho' : ''}"><div><strong>${esc(x.nome)}</strong> <span class="custo">${x.custo} Vida</span><br><span>${esc(x.texto)}</span></div>${tem(l, x.id) ? '<span class="tag">escolhida</span>' : (N.adaptacoes.some((y) => tem(l, y.id)) ? '' : `<button class="btn mini" data-acao="evoluir" data-id="${x.id}"${(j.reserva || 0) < x.custo ? ' disabled' : ''}>Evoluir</button>`)}</div>`).join('')}</div></div>`;
}
function htmlAcaoNacao(l) {
  const N = G.nacoes[l]; const nm = N.acao.nome; const c = custoAcao(l); const j = S.jog[l] || {};
  const pe = (txt) => `<p class="nota">${txt}</p>`; const vazio = `<span class="nota">${esc(N.acao.vazio || 'Nenhuma região possível.')}</span>`;
  if (nm === 'Rio Abaixo') return j.rio ? pe(`<strong>Rio Abaixo ativo:</strong> arraste até ${maxRio(l)} unidades de uma água para qualquer outra água (já foram ${rioUsados(l)}) e clique em Concluir Marcha.`) : `<div class="linha-btn"><button class="btn sec" data-acao="acao-nacao" data-r="0">Ativar Rio Abaixo (grátis)</button></div>` + pe('Depois de ativar, este turno é de Marcha.');
  if (nm === 'Semear') { const alvos = semearAlvos(l); return `<div class="linha-btn"><button class="btn sec" data-acao="acao-nacao" data-r="0"${alvos.length ? '' : ' disabled'}>Semear (−${c} Vida): ${alvos.length ? 'regiões ' + alvos.join(', ') : 'nenhuma região'}</button></div>` + pe('A mesa escolhe as regiões com Aves de menos Vida. Conta o turno.'); }
  if (nm === 'Desembarque' && j.desemb) return pe(`<strong>Desembarque na região ${j.desemb.r}:</strong> as próximas ${2 - (j.desemb.n || 0)} compras de unidades comuns nascem lá. Clique em Concluir Recrutar quando terminar.`);
  if (nm === 'Mutar') { const bt = []; alvosAcao(l).forEach((id) => { const ts = new Set(unidadesEm(id).filter((p) => p.dono === l).map((p) => p.t)); if (ts.has('recruta')) bt.push(`<button class="marc" data-acao="acao-nacao" data-r="${id}" data-t="recruta"><b>${id}</b> Recruta → Guerreiro</button>`); if (ts.has('guerreiro')) bt.push(`<button class="marc" data-acao="acao-nacao" data-r="${id}" data-t="guerreiro"><b>${id}</b> Guerreiro → Campeão</button>`); });
    return `<div class="marcs">${bt.join('') || vazio}</div>` + pe(`Custa ${c} Vida e ${N.acao.livre ? 'não gasta ação (1 vez por turno)' : 'conta 1 ação'}.`); }
  if (nm === 'Controle Mental') {
    const sel = ctrlSel && S.pecas[ctrlSel] ? ctrlSel : '';
    if (sel) { const o = regiaoDe(S.pecas[sel]); const dest = vizinhos(o).filter((v) => !regiao(v).capital && minhasEm(v, S.pecas[sel].dono) < G.limiteRegiao);
      return pe(`Mover ${esc(rotulo(S.pecas[sel]))} da região ${o} para:`) + `<div class="marcs">${dest.map((v) => `<button class="marc" data-acao="acao-nacao" data-r="${v}" data-id="${sel}"><b>${v}</b> ${esc(regiao(v).nome)}</button>`).join('') || vazio}<button class="marc" data-acao="ctrl-sel" data-id="">cancelar</button></div>`; }
    const alvos = []; alvosAcao(l).forEach((id) => pecasEm(id).forEach(([k, p]) => { if (p.dono !== l && G.nacoes[p.dono] && forcaDe(p) === 1 && !imuneEfeito(p)) alvos.push(`<button class="marc" data-acao="ctrl-sel" data-id="${k}"><b>${id}</b> ${esc(rotulo(p))}</button>`); }));
    return `<div class="marcs">${alvos.join('') || vazio}</div>` + pe(`Escolha a unidade inimiga de força 1 (numa região sua ou vizinha), depois para onde ela vai. Custa ${c} Vida e ${N.acao.livre ? 'não gasta ação (1 vez por turno)' : 'conta 1 ação'}.`);
  }
  return `<div class="marcs">${alvosAcao(l).map((id) => `<button class="marc" data-acao="acao-nacao" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}${['Enxamear', 'Chamar a Chuva', 'Amaldiçoar'].includes(nm) ? ' · ' + vidaR(id) + ' Vida' : ''}</button>`).join('') || `<span class="nota">${nm === 'Enxamear' && tem(l, 'feromonio') ? 'Nenhuma região possível.' : esc(N.acao.vazio || 'Nenhuma região possível.')}</span>`}</div>
      <p class="nota">Clique na região: a mesa cobra ${c} Vida${N.acao.nota ? ', ' + esc(N.acao.nota) : ''}${nm === 'Desembarque' ? '; a sua próxima ação é Recrutar' : ''}; ${N.acao.livre ? 'não gasta ação (1 vez por turno)' : 'conta 1 ação'}.</p>`;
}
const semearAlvos = (l) => REG().filter((r) => !r.capital && vidaR(r.id) > 0 && vidaR(r.id) < G.vidaMax && unidadesEm(r.id).some((p) => p.dono === l)).sort((a, b) => vidaR(a.id) - vidaR(b.id) || a.id - b.id).slice(0, tem(l, 'ninhal') ? 3 : 2).map((r) => r.id);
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
  let itens = bonusBase(b, lado);
  if (cartaAtiva(b, oponenteDe(b, lado), 'o4')) itens = itens.filter((x) => !['terreno', 'apoio', 'flanco'].includes(x[0]));
  return itens;
}
function bonusBase(b, lado) {
  const r = regiao(b.regiao); const e = est(); const itens = [];
  const extra = [];
  if (lado === b.defensor && localDe(b.regiao) === 'forte') extra.push(['Forte', 2]);
  if (lado === b.defensor && regiao(b.regiao).capital) extra.push(['capital', G.defesaCapital || 0]);
  if (lado === b.atacante && regiao(b.regiao).capital === lado) extra.push(['retomada', G.retomadaCapital || 0]);
  if (b.vazia && lado === b.defensor) { const a = apoio(b.regiao, lado); const t = est() === 3 ? G.defesaVaziaInverno : G.defesaVazia; return [['território', t]].concat(a ? [['apoio', a]] : [], extra); }
  itens.push(...extra);
  const minhasB = unidadesEm(b.regiao).filter((p) => p.dono === lado); const conta2 = (t) => minhasB.filter((p) => p.t === t).length;
  if (lado === 'repteis') { if (e === 1 || r.terreno === 'deserto') itens.push(['Sangue-frio', 1]); if (e === 3 && !tem(lado, 'couraca')) itens.push(['inverno', -1]); }
  if (conta2('crocodilo') && agua(r.id)) itens.push(['Crocodilo', 1]);
  if (lado === 'anfibios') { if (vidaR(r.id) >= 3 && !r.capital) itens.push(['Bioindicador', 1]); else if (vidaR(r.id) <= 1 && !r.capital && !tem(lado, 'peleumida')) itens.push(['Bioindicador', -1]); }
  if (lado === 'peixes') { if (agua(r.id)) { const c = Math.floor(minhasB.length / 2); if (c) itens.push(['Cardume', c]); } else if (!tem(lado, 'guelras')) itens.push(['fora da água', -1]); }
  if (conta2('poraque')) itens.push(['Choque', 1]);
  if (lado === b.defensor && tem(lado, 'cromatoforos') && conta2('polvo')) itens.push(['Cromatóforos', 1]);
  if (lado === b.atacante && conta2('condor')) itens.push(['Condor', 1]);
  if (lado === b.defensor && tem(lado, 'plumagem') && r.terreno === 'floresta') itens.push(['Plumagem', 1]);
  if (lado === b.defensor && tem(lado, 'ninhotoxico') && vidaR(r.id) === 0 && !r.capital) itens.push(['Ninho Tóxico', 1]);
  if (lado === b.defensor && unidadesEm(b.regiao).some((p) => p.dono === b.atacante && p.t === 'assassino') && minhasB.length) itens.push(['Assassino', -Math.max(...minhasB.map(forcaDe))]);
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
    case 'e1': if (est() === 1 || r.terreno === 'deserto') m = [2, 'Banho de Sol']; break;
    case 'e4': m = [1, 'adversário −1']; break;
    case 'e5': if (!minhas.some((p) => p.t === 'crocodilo')) m = [-2, 'sem Crocodilo']; break;
    case 'f4': if (vidaR(r.id) >= 2) m = [1, 'Monge-Sapo']; break;
    case 'f5': if (!agua(r.id) && r.terreno !== 'floresta') m = [-2, 'fora de água e floresta']; break;
    case 'p1': if (unidadesEm(r.id).filter((p) => p.dono === oponenteDe(b, lado)).length < minhas.length) m = [2, 'Frenesi']; break;
    case 'p2': if (lado === b.defensor && agua(r.id)) m = [2, 'Contracorrente']; break;
    case 'p4': m = [1, 'adversário −1']; break;
    case 'p5': if (!agua(r.id)) m = [-2, 'fora da água']; break;
    case 'o2': if (lado === b.defensor) m = [1, 'Concha']; break;
    case 'o3': if (agua(r.id)) m = [1, 'Tentáculos']; break;
    case 'o5': if (!minhas.some((p) => p.t === 'kraken')) m = [-2, 'sem Kraken']; break;
    case 'v2': if (pecasEm(r.id).some(([id, p]) => p.dono === lado && (S.marcha || {})[id] && S.marcha[id] !== r.id && !vizinhos(r.id).includes(S.marcha[id]))) m = [2, 'Mergulho']; break;
    case 'v5': if (lado !== b.defensor) m = [-2, 'atacando']; break;
    case 'h2': if (minhas.some((p) => p.t === 'droide')) m = [1, 'Drone']; break;
    case 'u1': { const mortas = vizinhos(r.id).filter((v) => !regiao(v).capital && vidaR(v) === 0).length; if (mortas) m = [mortas, 'Radiação']; break; }
    case 'u5': if (r.terreno !== 'ruina' && !(vidaR(r.id) === 0 && !r.capital)) m = [-2, 'fora de ruína ou terra morta']; break;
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
  const ops = pecasEm(pd.regiao).filter(([, p]) => p.dono === pd.lado && !imuneEfeito(p) && (pd.exata ? forcaDe(p) === pd.forca : forcaDe(p) <= pd.forca));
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
  if (!pode) corpo = `<p>Aguardando ${esc(NOMES[rc.lado])} tirar ${nUn(rc.tirar)} e recuar.</p>`;
  else if (!minhas.length) corpo = `<div class="marcs"><button class="marc" data-acao="recuo-ir" data-r="0">Concluir recuo (nenhuma unidade sobrou)</button></div>`;
  else if (rc.tirar > 0) corpo = `<p>Escolha ${rc.tirar === 1 ? 'a unidade que sai' : 'as ' + rc.tirar + ' unidades que saem'}:</p><div class="marcs">${minhas.filter(([, p]) => p.t !== 'polvo').length ? '' : '<button class="marc" data-acao="recuo-pular">Só há Polvos: ninguém sai</button>'}${minhas.filter(([, p]) => p.t !== 'polvo' && (p.t !== 'guarda' || minhas.every(([, q]) => q.t === 'guarda' || q.t === 'polvo'))).map(([id, p]) => `<button class="marc" data-acao="recuo-tirar" data-id="${id}">${esc(TIPOS[p.t].nome)} (força ${forcaDe(p)})</button>`).join('')}</div>${rc.larvas > 0 ? `<p class="nota">A próxima unidade tirada vira Larva de ${esc(NOMES[rc.para])}.</p>` : ''}${minhas.some(([, p]) => p.t === 'guarda') ? '<p class="nota">A Guarda de Coral só sai se for a única unidade.</p>' : ''}`;
  else if (!minhas.length) corpo = `<div class="marcs"><button class="marc" data-acao="recuo-ir" data-r="0">Concluir (nenhuma unidade sobrou)</button></div>`;
  else corpo = `<p>Recue ${minhas.length === 1 ? 'a unidade restante' : 'as ' + minhas.length + ' unidades restantes'} para uma região vizinha que você domina:</p><div class="marcs">${destinos.map((id) => `<button class="marc" data-acao="recuo-ir" data-r="${id}"><b>${id}</b> ${esc(regiao(id).nome)}</button>`).join('') || '<button class="marc" data-acao="recuo-ir" data-r="0">Não há região sua vizinha: as unidades saem do mapa</button>'}</div>`;
  return `<div class="recuo"><strong>Recuo de ${esc(NOMES[rc.lado])} (região ${rc.regiao})</strong>${corpo}</div>`;
}
function renderBatalha() {
  const b = S.batalha || {}; const el = $('#batalha');
  if (S.perda) { el.innerHTML = htmlPerda() + (b.ativa ? '<p class="nota">A batalha continua depois da escolha.</p>' : (S.perda.teia ? '<p class="nota">Depois, clique de novo em Concluir Marcha.</p>' : '')); return; }
  if (!b.ativa && S.recuo) { el.innerHTML = htmlRecuo(); return; }
  if (!b.ativa && S.fim) { el.innerHTML = ''; return; }
  if (!b.ativa) {
    el.innerHTML = `<div class="bat-linha">${icone('batalha')}<strong>Batalha</strong>
      <select id="bat-reg" aria-label="Região da batalha">${REG().map((r) => `<option value="${r.id}"${r.id === batSel.r ? ' selected' : ''}>${r.id} · ${esc(r.nome)}</option>`).join('')}</select>
      <select id="bat-atk" aria-label="Quem ataca">${LUGARES.map((l) => `<option value="${l}"${l === (batSel.atk || meuLugar) ? ' selected' : ''}>${esc(NOMES[l])} ataca</option>`).join('')}</select>
      <button class="btn" data-acao="bat-iniciar">Iniciar batalha</button></div>
      ${S.marchaBat ? `<p class="veredito">Batalha da marcha resolvida. ${esc(NOMES[daVez()] || '')}: clique em <strong>Concluir Marcha</strong> para a próxima batalha ou para concluir a marcha.</p>` : ''}
      <span class="nota">Batalhas de marcha começam sozinhas ao clicar em Concluir Marcha; use este painel só para casos especiais. Força = unidades + carta + bônus (floresta e cidade: +1 para quem defende; apoio: +1 por região vizinha de quem defende, até +2; flanco: +1 para quem ataca vindo de 2 regiões, +2 de 3). Empate: vence quem defende. A mesa calcula os efeitos de força das cartas e aplica os efeitos de Vida e dos Rebeldes.</span>` + htmlRebeldes();
    return;
  }
  const r = regiao(b.regiao); const lados = [b.atacante, b.defensor]; const contas = {};
  const chaveRev = b.revelar ? b.regiao + ':' + lados.map((l) => (b.mostrou || {})[l] || '').join(',') : ''; const animar = chaveRev && chaveRev !== vistoRevelar; if (chaveRev) vistoRevelar = chaveRev;
  const linhas = lados.map((l) => {
    const k = contas[l] = conta(b, l); const N = G.nacoes[l];
    const cartaTxt = k.c ? `<strong>${esc(k.c.nome)}</strong> (${k.c.valor}${k.ef[0] ? (k.ef[0] > 0 ? ' +' : ' −') + Math.abs(k.ef[0]) + ' ' + esc(k.ef[1]) : (k.ef[1] ? ', ' + esc(k.ef[1]) : '')}) — ${esc(k.c.texto)}`
      : l === 'neutro' ? (b.revelar ? 'virando…' : 'carta aleatória do baralho dos Rebeldes') : (b.escolheu && b.escolheu[l] ? 'escolheu (oculta)' : (S.lugares[l] ? 'escolhendo…' : 'sem jogador'));
    return `<div class="bat-lado${animar ? ' vira' : ''}" style="--cor:${N ? N.cor : '#5a5a5a'}">${k.c ? arteCarta(k.c.id, N ? N.cor : null) : `<div class="verso">${glifo(N ? l : 'rebelde')}</div>`}
      <div><strong>${esc(NOMES[l])} ${l === b.atacante ? '(ataca)' : '(defende)'}</strong> · unidades ${k.base}${k.bon.map((x) => ` ${x[1] < 0 ? '−' : '+'} ${Math.abs(x[1])} ${x[0]}`).join('')}${b.revelar && k.c ? ` · <strong class="total">total ${k.total}</strong>` : ''}<br>carta: ${cartaTxt}</div></div>`;
  }).join('');
  const pronto = b.revelar && lados.every((l) => contas[l].c);
  const cancela = pronto ? lados.find((l) => cartaAtiva(b, l, 'f1') || (l === b.defensor && cartaAtiva(b, l, 'v1'))) : null;
  if (cancela) {
    el.innerHTML = `<div class="bat-topo">${icone('batalha')}<strong>Batalha na região ${r.id} · ${esc(r.nome)}</strong></div>${linhas}
      <p class="veredito"><strong>${esc(cartaPorId(cancela, b.mostrou[cancela]).nome)}:</strong> a batalha é cancelada. O atacante volta para onde estava e ninguém perde nada (as cartas continuam usadas).</p>
      <div class="bat-topo"><button class="btn mini sug" data-acao="bat-cancela-carta">Aplicar</button></div>`;
    return;
  }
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
const NOME_ACAO = { colher: 'Colher', recrutar: 'Recrutar', marchar: 'Marchar', acao: 'a ação da nação', evoluir: 'Evoluir' };
const feitas = (l) => (S.jog[l] || {}).feitas || {};
const chaveTurno = (l) => (S.estacao || 0) + ':' + ((S.jog[l] || {}).turnos || 0);
// fecha uma ação; na segunda, fecha o turno
const fimDeAcao = (patch, l, tipo) => {
  patch.marcha = {}; patch.pegos = {}; patch.lutas = {}; patch.marchaBat = false; patch.novasDom = {};
  patch['jog.' + l + '.ninhada'] = APAGAR; patch['jog.' + l + '.rio'] = APAGAR; patch['jog.' + l + '.desemb'] = APAGAR;
  const n = Object.keys(feitas(l)).length + 1;
  if (n >= (G.acoesPorTurno || 1)) return fimDeTurno(patch, l);
  patch['jog.' + l + '.feitas.' + tipo] = true; return patch;
};
const fimDeTurno = (patch, l) => {
  Object.entries(S.pecas || {}).forEach(([id, p]) => { if (p.dono === l && p.mole) patch['pecas.' + id + '.mole'] = typeof p.mole === 'number' && p.mole > 1 ? p.mole - 1 : APAGAR; });
  patch['jog.' + l + '.feitas'] = APAGAR; patch['jog.' + l + '.hab'] = APAGAR;
  const rcp = (S.jog[l] || {}).recupera; if (rcp && rcp.proprio) patch['jog.' + l + '.recupera.proprio'] = false; else patch['jog.' + l + '.recupera'] = APAGAR;
  patch['jog.' + l + '.ninhada'] = APAGAR; patch['jog.' + l + '.rio'] = APAGAR; patch['jog.' + l + '.desemb'] = APAGAR;
  patch.marcha = {}; patch.pegos = {}; patch.lutas = {}; patch.marchaBat = false; patch.novasDom = {}; patch['jog.' + l + '.turnos'] = ((S.jog[l] || {}).turnos || 0) + 1;
  return patch;
};
function spawn(patch, t, dono, rid, n = 1) {
  const c = centro(rid); const ja = unidadesEm(rid).length + Object.entries(patch).filter(([k, v]) => /^pecas\.[^.]+$/.test(k) && v && v.t && regiaoDe(v) === Number(rid)).length;
  for (let i = 0; i < n; i++) { const s = SLOTS[(ja + i) % SLOTS.length]; patch['pecas.' + t.slice(0, 2) + rnd()] = { t, dono, x: c.x + s[0], y: c.y + s[1], novo: chaveTurno(dono) }; }
}
async function acao(a, d) {
  const l = meuLugar; const j = l && S.jog[l]; const N = l && G.nacoes[l];
  if (S.fim && ['colher', 'sel-colher', 'comprar', 'ninhada', 'gratis', 'nasce', 'fim-recrutar', 'marchar', 'acao-nacao', 'ctrl-sel', 'evoluir', 'bat-iniciar', 'fim-estacao', 'recuperar'].includes(a)) { aviso('O jogo acabou: as ações estão travadas.'); return; }
  if (['colher', 'comprar', 'ninhada', 'fim-recrutar', 'marchar', 'acao-nacao', 'evoluir'].includes(a) && l && !livre && daVez() !== l) { aviso(daVez() ? 'Não é a sua vez: agora é de ' + NOMES[daVez()] + '. (Para corrigir algo, ligue "Mover livre".)' : 'Todos já fizeram os turnos da estação: encerre-a.'); return; }
  if ((['comprar', 'ninhada', 'fim-recrutar'].includes(a) || (a === 'gratis' && d.t === 'recruta')) && l && capitalOcupada(l) && !portas(l).length) { aviso('Sua capital está ocupada e você não domina nenhuma vizinha livre dela: não há onde recrutar.'); return; }
  if (['colher', 'comprar', 'fim-recrutar', 'acao-nacao', 'evoluir'].includes(a) && l && j && j.rio && !livre) { aviso('Rio Abaixo ativo: sua próxima ação é Marchar. Mova e clique em Concluir Marcha.'); return; }
  if (['colher', 'marchar', 'evoluir'].includes(a) && l && j && j.ninhada && !livre || (a === 'acao-nacao' && l && j && j.ninhada && !livre && N.acao.nome !== 'Desembarque')) { aviso('Você já começou a Recrutar neste turno: continue recrutando e clique em Concluir Recrutar.'); return; }
  if (['colher', 'comprar', 'ninhada', 'gratis', 'fim-recrutar', 'acao-nacao', 'evoluir'].includes(a) && l && jaMoveu(l) && !livre) { aviso('Você já moveu unidades neste turno. Clique em Concluir Marcha, ou volte as unidades com "Mover livre" se foi engano.'); return; }
  const tipoDe = { colher: 'colher', comprar: 'recrutar', ninhada: 'recrutar', 'fim-recrutar': 'recrutar', evoluir: 'evoluir' }[a] || (a === 'acao-nacao' && N && !N.acao.livre ? 'acao' : '');
  if (tipoDe && l && j && feitas(l)[tipoDe] && !livre) { aviso('Você já fez ' + NOME_ACAO[tipoDe] + ' neste turno. A segunda ação tem que ser outra.'); return; }
  switch (a) {
    case 'aba': aba = d.a; renderInfo(); break;
    case 'encerrar-turno': {
      if (!livre && daVez() !== l) break;
      if (jaMoveu(l) || j.ninhada || (S.batalha || {}).ativa || S.recuo || S.perda) { aviso('Termine a ação em andamento (Concluir Recrutar ou Concluir Marcha) antes de encerrar o turno.'); break; }
      const n = Object.keys(feitas(l)).length;
      await mudar(fimDeTurno({}, l), quem() + (n ? ' encerrou o turno depois de 1 ação.' : ' passou o turno sem agir.')); break;
    }
    case 'sentar': await sentar(d.l, !!d.forcar); break;
    case 'trocar-lugar': await sentar(LUGARES[(LUGARES.indexOf(meuLugar) + 1) % LUGARES.length]); break;
    case 'vida': { const atual = vidaR(d.r); const v = Number(d.v); const novo = atual === v ? v - 1 : v; await mudar({ ['vida.r' + d.r]: novo }, quem() + ': Vida da região ' + d.r + ' → ' + novo + (novo === 0 ? ' (morreu)' : '') + '.'); break; }
    case 'soma': { const v = Math.max(0, (j[d.c] || 0) + Number(d.d)); await mudar({ ['jog.' + l + '.' + d.c]: v }, quem() + ': ' + (d.c === 'reserva' ? 'reserva de Vida' : 'turnos') + ' → ' + v + '.'); break; }
    case 'sel-colher': { const id = Number(d.r); const max = G.regioesColher[est()]; if (selColher.has(id)) selColher.delete(id); else if (selColher.size < max) selColher.add(id); else aviso('No máximo ' + max + ' regiões nesta estação.'); renderPainel(); break; }
    case 'colher': {
      const patch = {}; let ganho = 0; const partes = [];
      [...selColher].forEach((id) => { const v = vidaR(id); const tira = rendeColher(l, id); ganho += tira + (localDe(id) === 'nascente' ? 1 : 0); patch['colhidas.r' + id] = true;
        if (v > 0 && !N.maquinas) { patch['vida.r' + id] = v - tira; partes.push(id + (v - tira === 0 ? ' (morreu)' : '')); } else partes.push(id + (v === 0 ? ' (terra morta)' : ' (sem tirar ficha)')); });
      if (controladas(l).includes(capitalDe(l))) { const cg = N.capitalColher || 1; ganho += cg; partes.push('capital +' + cg); }
      patch['jog.' + l + '.reserva'] = (j.reserva || 0) + ganho; somaEst(patch, l, 'colhe'); fimDeAcao(patch, l, 'colher'); selColher = new Set();
      await mudar(patch, quem() + ' colheu ' + ganho + ' de Vida (' + (partes.join(', ') || 'nada') + ').'); break;
    }
    case 'comprar': {
      const u = G.comuns.concat(N.unidades).find((x) => x.tipo === d.t); const cu = custoU(l, u);
      if ((j.reserva || 0) < cu) { aviso('Vida insuficiente para ' + u.nome + '.'); break; }
      const nq = (u.tipo === 'lobo' && tem(l, 'matilha')) || (u.tipo === 'droide' && tem(l, 'linha')) ? 2 : 1;
      const comum = G.comuns.some((x) => x.tipo === u.tipo); const dsb = j.desemb && comum && (j.desemb.n || 0) < 2 ? j.desemb : null;
      const onde = dsb ? dsb.r : ondeNasce(l);
      if (!cabe(l, nq) || !cabeEm(onde, l, nq)) break;
      const patch = { ['jog.' + l + '.reserva']: j.reserva - cu, ['jog.' + l + '.ninhada']: true }; spawn(patch, u.tipo, l, onde, nq);
      if (dsb) patch['jog.' + l + '.desemb.n'] = (dsb.n || 0) + 1;
      await mudar(patch, quem() + ' recrutou ' + (nq > 1 ? '2 × ' : '') + u.nome + ' (−' + cu + ' Vida)' + (onde !== capitalDe(l) ? ' na região ' + onde : '') + '.'); break;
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
      await mudar(fimDeAcao(patch, l, 'recrutar'), msg); break;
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
        if (pecasEm(r.id).some(([, p]) => p.dono === l && forcaDe(p) <= 2 && !imuneEfeito(p))) { await mudar({ perda: { regiao: r.id, lado: l, forca: 2, teia: true, motivo: 'teia de ' + NOMES[td] } }, quem() + ' entrou na teia de ' + NOMES[td] + ' na região ' + r.id + ': escolha 1 unidade de força 1 ou 2 que fica presa.'); return; }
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
      fimDeAcao(patch, l, 'marchar');
      await mudar(patch, msg); break;
    }
    case 'ctrl-sel': ctrlSel = d.id || ''; renderPainel(); break;
    case 'acao-nacao': {
      const rid = Number(d.r); const nm = N.acao.nome; if (!rid && !N.acao.semAlvo) break;
      const custo = custoAcao(l);
      if ((j.reserva || 0) < custo) { aviso('Vida insuficiente para ' + N.acao.nome + '.'); break; }
      if (N.acao.livre && j.hab && !livre) { aviso(nm + ' é livre, mas só 1 vez por turno, e você já usou.'); break; }
      if (nm === 'Desembarque' && feitas(l).recrutar && !livre) { aviso('Você já recrutou neste turno: Desembarque só serve antes do Recrutar.'); break; }
      if (nm === 'Rio Abaixo') { if (j.rio) break; await mudar({ ['jog.' + l + '.rio']: true, ['jog.' + l + '.hab']: true }, quem() + ' usou Rio Abaixo: neste turno, até ' + maxRio(l) + ' unidades vão de uma água para qualquer outra.'); break; }
      if (nm === 'Desembarque') { if (j.desemb) break; if (!alvosAcao(l).includes(rid)) { aviso('Desembarque só numa região sua, sem inimigos (não a capital).'); break; }
        await mudar({ ['jog.' + l + '.reserva']: j.reserva - custo, ['jog.' + l + '.desemb']: { r: rid, n: 0 }, ['jog.' + l + '.ninhada']: true, ['jog.' + l + '.hab']: true }, quem() + ' preparou um Desembarque na região ' + rid + ' (−' + custo + ' Vida): até 2 unidades comuns compradas agora nascem lá.'); break; }
      if (!N.acao.semAlvo && !['Controle Mental'].includes(nm) && !alvosAcao(l).includes(rid)) { aviso('Essa região não serve para ' + nm + '.'); break; }
      const patch = { ['jog.' + l + '.reserva']: j.reserva - custo }; if (N.acao.livre) patch['jog.' + l + '.hab'] = true; else fimDeAcao(patch, l, 'acao'); let msg = quem() + ' usou ' + N.acao.nome + ' na região ' + rid + ' (−' + custo + ' Vida)';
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
        const v = vidaR(rid) - 1; patch['vida.r' + rid] = v; patch['colhidas.r' + rid] = true; if (!dono(rid)) { patch['dominio.r' + rid] = l; somaEst(patch, l, 'novas'); } spawn(patch, 'larva', l, rid, 2); msg += ': 2 Larvas; a região fica com ' + v + ' de Vida' + (v === 0 ? ' e morre' : '') + '.';
      } else if (nm === 'Amaldiçoar') { patch['maldicoes.r' + rid] = l; msg += ': ela não paga Tributo ao dono, e no fim da estação perde ' + (tem(l, 'peconha') ? 2 : 1) + ' de Vida, que vai para a reserva dos Répteis.';
      } else if (nm === 'Chamar a Chuva') { const v = Math.min(G.vidaMax, vidaR(rid) + 2); patch['vida.r' + rid] = v; msg += ': chuva, a região fica com ' + v + ' de Vida.';
      } else if (nm === 'Semear') { const al = semearAlvos(l); if (!al.length) { aviso('Nenhuma região viva com Aves para semear.'); break; } al.forEach((id) => { patch['vida.r' + id] = vidaR(id) + 1; }); msg = quem() + ' semeou (−' + custo + ' Vida): +1 de Vida nas regiões ' + al.join(', ') + '.';
      } else if (nm === 'Mutar') { const para = d.t === 'recruta' ? 'guerreiro' : 'campeao'; const alvo = pecasEm(rid).find(([, p]) => p.dono === l && p.t === d.t); if (!alvo || !TIPOS[para]) { aviso('Não há essa unidade nessa região.'); break; } patch['pecas.' + alvo[0] + '.t'] = para; msg += ': ' + TIPOS[d.t].nome + ' virou ' + TIPOS[para].nome + '.';
      } else if (nm === 'Controle Mental') { const pc = S.pecas[d.id]; if (!pc || forcaDe(pc) !== 1 || imuneEfeito(pc)) { aviso('Escolha uma unidade inimiga de força 1.'); break; } const o = regiaoDe(pc); if (!vizinhos(o).includes(rid)) break;
        const c0 = centro(rid); const sl = SLOTS[unidadesEm(rid).length % SLOTS.length]; patch['pecas.' + d.id + '.x'] = c0.x + sl[0]; patch['pecas.' + d.id + '.y'] = c0.y + sl[1]; ctrlSel = '';
        msg = quem() + ' usou Controle Mental (−' + custo + ' Vida): ' + rotulo(pc) + ' foi da região ' + o + ' para a ' + rid + '.';
      } else if (N.acao.nome === 'Muda') {
        const alvo = pecasEm(rid).find(([, p]) => p.dono === l && p.t === 'guerreiro'); if (!alvo) { aviso('Não há Guerreiro seu nessa região.'); break; }
        patch['pecas.' + alvo[0]] = APAGAR; patch['pecas.gu' + rnd()] = { t: 'guarda', dono: l, x: alvo[1].x, y: alvo[1].y, mole: 2 };
        msg += ': um Guerreiro virou Guarda de Coral, com força ' + (tem(l, 'exoesqueleto') ? 1 : 0) + ' até o fim do próximo turno dos ' + NOMES[l] + ' (depois, força 3).';
      }
      await mudar(patch, msg); break;
    }
    case 'escolher': {
      const b = S.batalha || {}; const op = oponenteDe(b, l); const tele = (x, y) => G.nacoes[x] && G.nacoes[x].telepatia && G.nacoes[y] && y !== 'anfibios';
      if (tele(l, op) && !(b.escolheu || {})[op]) { aviso('Telepatia: espere ' + NOMES[op] + ' escolher; a carta dele aparece antes da sua escolha.'); break; }
      if (tele(op, l)) {
        const usadas = Object.assign({}, (S.jog[l] || {}).usadas, { [d.c]: true }); const todas = G.nacoes[l].cartas.every((c) => usadas[c.id]);
        await mudar({ ['batalha.escolheu.' + l]: true, ['batalha.mostrou.' + l]: d.c, ['jog.' + l + '.usadas']: todas ? {} : usadas }, quem() + ' escolheu ' + cartaPorId(l, d.c).nome + ', revelada pela Telepatia dos ' + NOMES[op] + '.'); break;
      }
      await loja.atualizarPrivado(cod, uidDe(l), { escolhida: d.c }); await mudar({ ['batalha.escolheu.' + l]: true }, quem() + ' escolheu a carta de combate.'); break;
    }
    case 'dispensar-carta': await mudar({ ['jog.' + l + '.recupera']: APAGAR }, quem() + ' não quis recuperar carta.'); break;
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
      const tp = rc.tipo || 'larva';
      if (rc.larvas > 0 && unidadesDe(rc.para) < limiteDe(rc.para) && S.pecas[d.id].t !== 'droide') {
        await mudar({ ['pecas.' + d.id + '.t']: tp, ['pecas.' + d.id + '.dono']: rc.para, ['pecas.' + d.id + '.mole']: APAGAR, 'recuo.tirar': Math.max(0, rc.tirar - 1), 'recuo.larvas': rc.larvas - 1 }, NOMES[rc.lado] + ' perdeu ' + rotulo(S.pecas[d.id]) + ', que virou ' + (tp === 'recruta' ? 'Recruta' : 'Larva') + ' de ' + NOMES[rc.para] + '.'); break;
      }
      const cap = capitalDe(rc.lado);
      if (rc.regenera && cap && !capitalOcupada(rc.lado) && minhasEm(cap, rc.lado) < limiteRegiao(cap, rc.lado)) { const c = centro(cap); const sl = SLOTS[minhasEm(cap, rc.lado) % SLOTS.length];
        await mudar({ ['pecas.' + d.id + '.x']: c.x + sl[0], ['pecas.' + d.id + '.y']: c.y + sl[1], 'recuo.tirar': Math.max(0, rc.tirar - 1) }, 'Regeneração: ' + rotulo(S.pecas[d.id]) + ' voltou para a capital.'); break; }
      await mudar({ ['pecas.' + d.id]: APAGAR, 'recuo.tirar': Math.max(0, rc.tirar - 1) }, NOMES[rc.lado] + ' tirou ' + rotulo(S.pecas[d.id]) + ' (perda da batalha).'); break;
    }
    case 'recuo-pular': { if (S.recuo) await mudar({ 'recuo.tirar': 0 }, 'Nenhuma unidade de ' + NOMES[S.recuo.lado] + ' pode sair (Polvo).'); break;
    }
    case 'recuo-ir': {
      const rc = S.recuo; if (!rc) break; const destino = Number(d.r); const patch = { recuo: APAGAR };
      const resto = pecasEm(rc.regiao).filter(([, p]) => p.dono === rc.lado);
      if (destino) { const c = centro(destino); const ja = unidadesEm(destino).length; resto.forEach(([id], i) => { const sl = SLOTS[(ja + i) % SLOTS.length]; patch['pecas.' + id + '.x'] = c.x + sl[0]; patch['pecas.' + id + '.y'] = c.y + sl[1]; }); }
      else resto.forEach(([id]) => { patch['pecas.' + id] = APAGAR; });
      await mudar(patch, NOMES[rc.lado] + (destino ? ' recuou ' + nUn(resto.length) + ' para a região ' + destino + '.' : ' não tinha para onde recuar: ' + nUn(resto.length) + (resto.length === 1 ? ' saiu' : ' saíram') + ' do mapa.')); break;
    }
    case 'evoluir': {
      const ad = (N.adaptacoes || []).find((x) => x.id === d.id); if (!ad || tem(l, ad.id)) break;
      if ((N.adaptacoes || []).some((x) => tem(l, x.id))) { aviso('Cada nação escolhe só 1 Adaptação por partida.'); break; }
      if ((j.reserva || 0) < ad.custo) { aviso('Vida insuficiente para ' + ad.nome + '.'); break; }
      await mudar(fimDeAcao({ ['jog.' + l + '.reserva']: j.reserva - ad.custo, ['jog.' + l + '.adapt.' + ad.id]: true }, l, 'evoluir'), quem() + ' evoluiu: ' + ad.nome + ' (−' + ad.custo + ' Vida). ' + ad.texto); break;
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
      const vidaAntes = vidaR(b.regiao); let vida = vidaAntes; if (!capital && cv !== 'v4') vida = Math.max(0, vida - 1);
      if (!capital && (cv === 'e4' || cp === 'e4') && vida > 0) vida -= 1;
      const patch = { batalha: { ativa: false } }; const notas = [];
      const res = (l) => ((S.jog[l] || {}).reserva || 0);
      const delta = {}; const add = (l, n) => { if (G.nacoes[l]) delta[l] = (delta[l] || 0) + n; };
      let msg = NOMES[venceu] + ' venceu a batalha na região ' + b.regiao + '.';
      somaEst(patch, venceu, 'vit'); if (perdeu === 'neutro') somaEst(patch, venceu, 'vitReb');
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
        const q = Math.min(res(perdeu), Math.max(G.pilhagemAtacante, G.saqueCapitalFixo)); if (q > 0) { add(perdeu, -q); add(venceu, q); } msg += ' Capital invadida! Saque: ' + q + ' Vida de ' + NOMES[perdeu] + ' para ' + NOMES[venceu] + '.';
      } else {
        add(venceu, G.vitoriaBanco); msg += ' Vitória: +' + G.vitoriaBanco + ' Vida do banco.';
        let quanto = cp === 'o1' ? 0 : Math.min((atkV ? G.pilhagemAtacante : G.pilhagemDefensor) + (cv === 'm4' ? 1 : 0), res(perdeu));
        if (cp === 'o1') msg += ' Tinta: sem pilhagem.';
        if (atkV && capital) { quanto = Math.min(res(perdeu), Math.max(quanto, G.saqueCapitalFixo)); msg += ' Capital invadida!'; }
        if (quanto > 0) { add(perdeu, -quanto); add(venceu, quanto); msg += ' Pilhagem: ' + quanto + ' Vida de ' + NOMES[perdeu] + ' para ' + NOMES[venceu] + '.'; }
      }
      // cartas das nações com efeito depois da batalha
      if (cv === 'i3' && !capital && vida > 0) { vida -= 1; add(venceu, 1); notas.push('Devorar: mais 1 de Vida da região foi para a reserva de ' + NOMES[venceu]); }
      if (cv === 'v4') notas.push('Sementes ao Vento: a região não perdeu Vida');
      if (cv === 'e3') { const alvo = vizinhos(b.regiao).find((v) => dono(v) === perdeu && !regiao(v).capital && !(S.maldicoes || {})['r' + v]); if (alvo) { patch['maldicoes.r' + alvo] = venceu; notas.push('Bote da Serpente: maldição na região ' + alvo); } }
      if (cv === 'u3') { const rc0 = pecasEm(b.regiao).find(([, p]) => p.dono === venceu && p.t === 'recruta'); if (rc0) { patch['pecas.' + rc0[0] + '.t'] = 'guerreiro'; notas.push('Mutação Súbita: 1 Recruta virou Guerreiro'); } }
      if (cv === 'f2' && Object.keys((S.jog[venceu] || {}).usadas || {}).some((c) => c !== 'f2')) { patch['jog.' + venceu + '.recupera'] = { menos: 'f2', proprio: venceu === daVez() }; notas.push('Língua Rápida: ' + NOMES[venceu] + ' recupera 1 carta'); }
      if (cp === 'f3' && G.nacoes[venceu] && pecasEm(b.regiao).some(([, p]) => p.dono === venceu && !imuneEfeito(p))) { patch.perda = { regiao: b.regiao, lado: venceu, forca: 99, motivo: 'Pele Venenosa' }; notas.push('Pele Venenosa: ' + NOMES[venceu] + ' também tira 1 unidade'); }
      if (cv === 'c3' && venceu === b.defensor && !capital) { vida = Math.min(G.vidaMax, vida + 1); notas.push('Recife Vivo: a região ganhou +1 de Vida'); }
      if (cv === 'i1' && (capital || vida > 0)) { if (minhasEm(b.regiao, venceu) + 2 <= limiteRegiao(b.regiao, venceu) && unidadesDe(venceu) + 2 <= limiteDe(venceu)) { spawn(patch, 'larva', venceu, b.regiao, 2); notas.push('Eclosão: 2 Larvas na região'); } else notas.push('Eclosão: sem espaço no limite de unidades'); }
      const semTropa = b.vazia && perdeu === b.defensor;
      if (!capital && vidaAntes > 0) { patch['vida.r' + b.regiao] = vida; msg += ' A região fica com ' + vida + ' de Vida' + (vida === 0 ? ' e morre' : '') + '.'; }
      Object.entries(delta).forEach(([l, n]) => { patch['jog.' + l + '.reserva'] = Math.max(0, res(l) + n); });
      if (G.nacoes[perdeu]) {
        let nu = (perdeu === b.atacante ? (b.vazia ? G.unidadesPerdaVazia : G.unidadesPerdaAtacante) : G.unidadesPerdaDefensor) + (perdeu === b.atacante && rc === 'r2' ? 1 : 0) + (cv === 'c4' && venceu === b.defensor ? 1 : 0) + (['p3', 'h4'].includes(cv) ? 1 : 0) - (['a2', 'e2'].includes(cp) ? 1 : 0);
        if (['v3', 'h1'].includes(cp)) nu = 0;
        const qt = unidadesEm(b.regiao).filter((p) => p.dono === perdeu).length;
        if (cv === 'a3') nu = qt;
        const elef = perdeu === b.defensor && !b.vazia ? pecasEm(b.regiao).find(([, p]) => p.dono === perdeu && p.t === 'elefante') : null;
        if (elef && cv !== 'a3') { nu = 0; notas.push('Elefante Matriarca: nenhuma unidade de ' + NOMES[perdeu] + ' sai, todas recuam'); }
        const tipoConv = cv === 'u4' ? 'recruta' : 'larva';
        const nLarva = G.nacoes[venceu] ? Math.min(cv === 'u4' ? 1 : (cv === 'i4' ? 1 : 0) + (unidadesEm(b.regiao).some((p) => p.dono === venceu && p.t === 'vespa') ? 1 : 0), Math.min(nu, qt)) : 0;
        nu = Math.max(0, nu);
        if (qt) { patch.recuo = { regiao: b.regiao, lado: perdeu, tirar: Math.min(nu, qt), larvas: nLarva, tipo: tipoConv, para: venceu, qualquer: cp === 'a2', regenera: cp === 'u2' }; notas.push(NOMES[perdeu] + (Math.min(nu, qt) === 0 ? ' não perde unidade' : ' tira ' + Math.min(nu, qt) + (Math.min(nu, qt) > 1 ? ' unidades' : ' unidade')) + (nLarva ? ' (' + nLarva + ' vira' + (nLarva > 1 ? 'm ' : ' ') + (tipoConv === 'recruta' ? 'Recruta' : 'Larva') + (nLarva > 1 ? 's' : '') + ' de ' + NOMES[venceu] + ')' : '') + ' e recua o resto pelo painel de recuo'); }
        if (unidadesEm(b.regiao).some((p) => p.dono === venceu && p.t === 'escorpiao')) notas.push('Escorpião: ' + NOMES[perdeu] + ' não recupera carta');
        else if (Object.keys((S.jog[perdeu] || {}).usadas || {}).filter((c) => c !== cp).length) { patch['jog.' + perdeu + '.recupera'] = { menos: cp || '', proprio: perdeu === daVez() }; notas.push(NOMES[perdeu] + ' pode recuperar 1 carta usada' + (cp ? ', menos a desta batalha' : '')); }
      }
      if (capital && atkV && G.nacoes[venceu]) { patch['invasao.' + R.capital] = venceu; notas.push('a capital de ' + NOMES[R.capital] + ' está ocupada: sem Tributo, e as unidades novas nascem numa vizinha dominada, até ela ser retomada'); }
      if (!capital && G.nacoes[venceu] && dono(b.regiao) !== venceu) { patch['dominio.r' + b.regiao] = venceu; somaEst(patch, venceu, 'novas'); notas.push('a região passa a ser de ' + NOMES[venceu]); }
      if (notas.length) msg += ' ' + notas.map((n) => n[0].toUpperCase() + n.slice(1)).join('. ') + '.';
      await mudar(patch, msg); break;
    }
    case 'bat-cancela-carta': {
      const b = S.batalha; if (!b || !b.ativa) break; const patch = { batalha: { ativa: false } }; let volta = 0;
      pecasEm(b.regiao).filter(([, p]) => p.dono === b.atacante).forEach(([id], i) => { const o = (S.marcha || {})[id]; if (o && regiao(o)) { const c = centro(o); const sl = SLOTS[(minhasEm(o, b.atacante) + i) % SLOTS.length]; patch['pecas.' + id + '.x'] = c.x + sl[0]; patch['pecas.' + id + '.y'] = c.y + sl[1]; patch['marcha.' + id] = APAGAR; volta++; } });
      await mudar(patch, 'A batalha na região ' + b.regiao + ' foi cancelada pela carta. ' + (volta ? NOMES[b.atacante] + ' voltou ' + nUn(volta) + ' para onde estava.' : '')); break;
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
  const e = S.estacao; const x = G.estacoes[e]; const patch = {}; const notas2 = [];
  // objetivo da estação: quem cumprir melhor leva os pontos; empate, 1 para cada empatado; ninguém pontua se todos ficarem em 0 (salvo o Pacto)
  let objMsg = ''; const ob = objetivoDa(e);
  if (ob) { const vals = LUGARES.map((l) => [l, valorObjetivo(ob.id, l)]); const top = Math.max(...vals.map((v) => v[1])); const ganh = vals.filter((v) => v[1] === top).map((v) => v[0]);
    const pts = (G.pontosObjetivo || [])[e] || 2;
    if (top > 0 || ob.id === 'pacto') { const q = ganh.length > 1 ? 1 : pts; ganh.forEach((l) => { patch['objPts.' + l] = pontosObjetivos(l) + q; }); objMsg = ' Objetivo ' + ob.nome + ': ' + ganh.map((l) => NOMES[l]).join(' e ') + ' +' + q + (ganh.length > 1 ? ' (empate)' : '') + '.'; }
    else objMsg = ' Objetivo ' + ob.nome + ': ninguém pontuou.'; }
  patch.est = {};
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
  const V = (id) => patch['vida.r' + id] ?? vidaR(id); const setV = (id, v) => { patch['vida.r' + id] = Math.max(0, Math.min(G.vidaMax, v)); };
  Object.entries(S.maldicoes || {}).forEach(([k, quem0]) => { const id = Number(k.slice(1)); if (!regiao(id) || dono(id) === quem0 || V(id) <= 0) return; const q = Math.min(V(id), tem(quem0, 'peconha') ? 2 : 1); setV(id, V(id) - q); const kr = 'jog.' + quem0 + '.reserva'; patch[kr] = (patch[kr] ?? ((S.jog[quem0] || {}).reserva || 0)) + q; notas2.push('maldição: região ' + id + ' −' + q + ', +' + q + ' para ' + NOMES[quem0]); });
  patch.maldicoes = {};
  Object.entries(S.pecas || {}).forEach(([id, p]) => { const rid = regiaoDe(p); if (!rid) return;
    if (p.t === 'girino' && (agua(rid) || (tem(p.dono, 'metamorfose') && V(rid) > 0))) { patch['pecas.' + id + '.t'] = 'guerreiro'; notas2.push('Girino virou Guerreiro na região ' + rid); }
    if (p.t === 'arara' && !regiao(rid).capital && V(rid) > 0) { setV(rid, V(rid) + 1); notas2.push('Arara: região ' + rid + ' +1'); }
    if (p.t === 'colosso' && !regiao(rid).capital && V(rid) > 0) { setV(rid, V(rid) - 1); notas2.push('Colosso: região ' + rid + ' −1'); } });
  LUGARES.filter((l) => G.nacoes[l].maquinas).forEach((l) => { const pol = []; controladas(l).forEach((id) => { if (regiao(id).capital || V(id) <= 0) return; if (tem(l, 'filtros') && V(id) <= 1) return; setV(id, V(id) - 1); pol.push(id); }); if (pol.length) notas2.push('poluição de ' + NOMES[l] + ': regiões ' + pol.join(', ') + ' −1'); });
  let vm = REG().filter((r) => !r.capital).reduce((s, r) => s + (patch['vida.r' + r.id] ?? vidaR(r.id)), 0);
  const morreu = vm <= limiteMundo();
  const acabou = e >= 3 || morreu;
  if (!acabou) patch.estacao = e + 1; else patch.fim = true;
  let msg = `Fim d${x.art} ${x.nome.toLowerCase()}${x.recupera ? ': +1 de Vida em cada região viva' : ''}.` + (trib.length ? ' Tributo: ' + trib.join(', ') + '.' : '');
  if (acabou) {
    const jog = JSON.parse(JSON.stringify(S.jog)); LUGARES.forEach((l) => { const k = 'jog.' + l + '.reserva'; if (k in patch) jog[l].reserva = patch[k]; });
    S = Object.assign({}, S, { jog, vida: Object.assign({}, S.vida, Object.fromEntries(Object.entries(patch).filter(([k]) => k.startsWith('vida.')).map(([k, v]) => [k.slice(5), v]))) });
    msg += (morreu && e < 3 ? ' O mundo morreu (Vida do mapa ' + vm + ').' : '') + ' Fim do jogo!' + objMsg + ' Placar final na tela de fim de jogo.'; objMsg = '';
  }
  msg += objMsg;
  if (notas2.length) msg += ' Efeitos: ' + notas2.join('; ') + '.';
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

$('#btn-inicio').addEventListener('click', () => { location.href = location.pathname; });
try { const ult = localStorage.getItem('guerra-ultima'); const bv = $('#btn-voltar-mesa');
  if (ult && bv) { bv.hidden = false; bv.textContent = ult === 'local' ? 'Voltar para o teste local' : 'Voltar para a mesa ' + ult; bv.addEventListener('click', () => { location.search = ult === 'local' ? '?local=1' : '?mesa=' + ult; }); } } catch (e) { /* sem armazenamento */ }
const qs = new URLSearchParams(location.search);
if (qs.get('local')) { (async () => { if (await iniciarLoja('local')) { if (await loja.existe('LOCAL8')) entrar('LOCAL8'); else criar('local'); } })(); }
else if (qs.get('mesa')) { $('#cod-entrar').value = qs.get('mesa'); entrarCodigo(); }

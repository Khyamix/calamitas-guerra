// Gera o mapa da partida: forma pelo número de nações, pilha de hexágonos sorteada
// (equilibrada por terreno) e um teste de justiça entre as capitais.
const embaralha = (a, rnd) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function geometria(M, regioes) {
  const cx = (r) => [r.left + M.hexL / 2, r.top + M.hexA / 2];
  const viz = {};
  regioes.forEach((a) => { viz[a.id] = regioes.filter((b) => b !== a && Math.hypot(cx(a)[0] - cx(b)[0], cx(a)[1] - cx(b)[1]) < 200).map((b) => b.id); });
  const dist = (orig) => { const d = { [orig]: 0 }; const fila = [orig]; while (fila.length) { const x = fila.shift(); viz[x].forEach((y) => { if (d[y] === undefined) { d[y] = d[x] + 1; fila.push(y); } }); } return d; };
  return { viz, dist };
}

// pega n hexágonos da pilha, um de cada terreno por vez (diferença de no máximo 1 entre terrenos)
function sorteiaPilha(pilha, n, rnd) {
  const grupos = {}; pilha.forEach((t) => { (grupos[t.terreno] = grupos[t.terreno] || []).push(t); });
  Object.keys(grupos).forEach((k) => { grupos[k] = embaralha(grupos[k], rnd); });
  const ordem = embaralha(Object.keys(grupos), rnd); const saida = [];
  for (let volta = 0; saida.length < n && volta < 99; volta++) ordem.forEach((k) => { if (saida.length < n && grupos[k][volta]) saida.push(grupos[k][volta]); });
  return embaralha(saida, rnd);
}

export function gerarMapa(G, lugares, rnd = Math.random) {
  const M = G.mapa; const forma = M.formas[lugares.length] || M.formas[2]; const E = M.equilibrio;
  const cel = [];
  forma.colunas.forEach((linhas, c) => linhas.forEach((l) => cel.push({ c, l, left: c * M.passoX, top: l * M.passoY + (c % 2 === 0 ? M.desloca : 0) })));
  cel.sort((a, b) => a.c - b.c || a.l - b.l).forEach((x, i) => { x.id = i + 1; });
  const { dist } = geometria(M, cel);
  const capIds = forma.capitais.map(([c, l]) => cel.find((x) => x.c === c && x.l === l).id);
  const D = Object.fromEntries(capIds.map((id) => [id, dist(id)]));
  const peso = (d) => (d === 1 ? 1 : d === 2 ? 0.5 : 0);
  let melhor = null;
  for (let t = 0; t < E.tentativas; t++) {
    const donos = embaralha(lugares, rnd); // qual nação fica em qual capital
    const capDe = Object.fromEntries(capIds.map((id, i) => [id, donos[i]]));
    const livres = cel.filter((x) => !capDe[x.id]);
    // nações que precisam de água: 1 hexágono de água a mais no mapa para cada uma
    const extra = Math.min(lugares.filter((l) => G.nacoes[l].precisaAgua).length, livres.length);
    let tiles = sorteiaPilha(G.pilha, livres.length, rnd);
    const aguasSobra = embaralha(G.pilha.filter((t) => t.terreno === 'agua' && !tiles.includes(t)), rnd);
    for (let k = 0; k < extra && aguasSobra.length; k++) {
      // troca um hexágono do terreno mais comum (que não seja água) por uma água
      const cont = {}; tiles.forEach((t) => { if (t.terreno !== 'agua') cont[t.terreno] = (cont[t.terreno] || 0) + 1; });
      const alvo = Object.keys(cont).sort((x, y) => cont[y] - cont[x] || rnd() - 0.5)[0]; if (!alvo) break;
      const i = tiles.findIndex((t) => t.terreno === alvo); tiles[i] = aguasSobra.pop();
    }
    tiles = embaralha(tiles, rnd);
    const regioes = cel.map((x) => {
      const base = { id: x.id, left: x.left, top: x.top };
      if (capDe[x.id]) { const N = G.nacoes[capDe[x.id]]; return Object.assign(base, { nome: N.capitalNome, terreno: N.capitalTerreno, capital: capDe[x.id], vida: 3 }); }
      const tl = tiles[livres.indexOf(x)]; return Object.assign(base, { nome: tl.nome, terreno: tl.terreno, vida: tl.vida });
    });
    const comuns = regioes.filter((r) => !r.capital);
    // nota de justiça: Vida perto de cada capital, terreno de defesa perto, terreno favorito
    const valor = capIds.map((cid) => comuns.reduce((s, r) => s + r.vida * peso(D[cid][r.id]), 0));
    const defesa = capIds.map((cid) => comuns.filter((r) => D[cid][r.id] <= 2 && G.terrenoDefensivo.includes(r.terreno)).length);
    const favOk = capIds.every((cid) => { const N = G.nacoes[capDe[cid]]; const fav = N.precisaAgua ? 'agua' : N.terrenoFavorito; return !fav || comuns.some((r) => r.terreno === fav && D[cid][r.id] <= (N.precisaAgua ? 1 : 2)); });
    const difV = Math.max(...valor) - Math.min(...valor); const difD = Math.max(...defesa) - Math.min(...defesa);
    // acampamentos: um por capital, à mesma distância dela e mais perto dela que das outras
    let rebeldes = null;
    for (const d of embaralha(G.rebeldesDistancia, rnd)) {
      const escolha = [];
      for (const cid of embaralha(capIds, rnd)) {
        const ok = comuns.filter((r) => r.vida > 0 && !escolha.includes(r.id) && D[cid][r.id] === d && capIds.every((o) => o === cid || D[o][r.id] > d));
        if (!ok.length) break; escolha.push(ok[Math.floor(rnd() * ok.length)].id);
      }
      if (escolha.length === capIds.length) { rebeldes = escolha; break; }
    }
    const media = G.pilha.reduce((s, x) => s + x.vida, 0) / G.pilha.length;
    const difT = Math.abs(comuns.reduce((s, r) => s + r.vida, 0) - media * comuns.length); const totOk = difT <= E.vidaTotal;
    const nota = difV * 2 + difD + (favOk ? 0 : 5) + (totOk ? 0 : difT) + (rebeldes ? 0 : 50);
    const cand = { regioes, rebeldes: rebeldes || [], nota, valor, defesa };
    if (difV <= E.vidaPerto && difD <= E.defesaPerto && favOk && totOk && rebeldes) { melhor = cand; break; }
    if (!melhor || nota < melhor.nota) melhor = cand;
  }
  // locais especiais: a 2+ passos de toda capital, fora dos acampamentos, sem encostar um no outro;
  // entre 400 sorteios, fica o conjunto em que a proximidade (soma de 1/distância) é mais parecida entre as capitais
  const nLoc = (G.locaisPorMesa || {})[lugares.length] || 0;
  if (nLoc && G.locais) {
    const { viz } = geometria(M, melhor.regioes);
    const cands = melhor.regioes.filter((r) => !r.capital && !melhor.rebeldes.includes(r.id) && capIds.every((c) => D[c][r.id] >= 2));
    let melhorSet = null; let melhorNota = Infinity;
    for (let t = 0; t < 400; t++) {
      const set = [];
      for (const r of embaralha(cands, rnd)) { if (set.length >= nLoc) break; if (set.some((u) => viz[u].includes(r.id))) continue; set.push(r.id); }
      if (set.length < nLoc) continue;
      const perto = capIds.map((c) => set.reduce((s, id) => s + 1 / D[c][id], 0));
      const nota = Math.max(...perto) - Math.min(...perto);
      if (nota < melhorNota) { melhorNota = nota; melhorSet = set; if (nota < 0.01) break; }
    }
    if (melhorSet) { const tipos = embaralha(G.locais.map((x) => x.id), rnd); melhorSet.forEach((id, k) => { melhor.regioes.find((r) => r.id === id).local = tipos[k]; }); }
  }
  const largura = Math.max(...cel.map((x) => x.left)) + M.hexL; const altura = Math.max(...cel.map((x) => x.top)) + M.hexA;
  return { regioes: melhor.regioes, rebeldes: melhor.rebeldes, largura, altura, justica: { vidaPerto: melhor.valor, defesaPerto: melhor.defesa } };
}

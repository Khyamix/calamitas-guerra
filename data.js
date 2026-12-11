// Calamitas: Guerra em Orbis Fractus — conteúdo da versão 4 ("a Vida é tudo").
// Para mudar regras, cartas, unidades ou o mapa, edite só este arquivo.
window.GUERRA = {
  versao: '4.2',
  limiteUnidadesPadrao: 10, // unidades em campo por nação (cada nação pode ter o seu)
  turnosPorEstacao: 4,
  regioesColher: [3, 3, 4, 3], // por estação (Colheita no outono)
  limiteMundoPorJogador: 4, // o mundo morre com Vida total do mapa <= isto × jogadores
  vidaInicialReserva: 2,
  estacoes: [
    { nome: 'Primavera', art: 'a', evento: 'Ninhada', efeito: 'Recrutar dá 1 Recruta grátis a mais.', fim: '+1 de Vida em cada região viva.', recupera: true },
    { nome: 'Verão', art: 'o', evento: 'Calor', efeito: 'Quem ataca tem +1 de força.', fim: 'Nada se recupera.', recupera: false },
    { nome: 'Outono', art: 'o', evento: 'Colheita', efeito: 'Colher pega de até 4 regiões.', fim: '+1 de Vida em cada região viva.', recupera: true },
    { nome: 'Inverno', art: 'o', evento: 'Escassez', efeito: 'Marchar custa 1 Vida.', fim: 'Fim do jogo.', recupera: false },
  ],
  terrenos: {
    floresta: '#a9c793', agua: '#a6cadb', deserto: '#e8cf95', ruina: '#c4bdb1', cidade: '#cfbadb', capital: '#1f1b16',
  },
  terrenoDefensivo: ['floresta', 'cidade'], // +1 para quem defende
  // left/top em px no mapa de 800 × 520 (hexágonos de 196 × 170)
  regioes: [
    { id: 1, nome: 'Formigueiro Profundo', terreno: 'floresta', capital: 'insetos', left: 0, top: 86, vida: 3 },
    { id: 2, nome: 'Desfiladeiro', terreno: 'deserto', left: 0, top: 259, vida: 1 },
    { id: 3, nome: 'Floresta Tropical', terreno: 'floresta', left: 150, top: 0, vida: 3 },
    { id: 4, nome: 'Zona Radioativa', terreno: 'ruina', left: 150, top: 173, vida: 1 },
    { id: 5, nome: 'Manguezal', terreno: 'agua', left: 150, top: 346, vida: 3 },
    { id: 6, nome: 'Pedra Solar', terreno: 'ruina', left: 300, top: 86, vida: 2 },
    { id: 7, nome: 'Ruínas Reconstruídas', terreno: 'cidade', left: 300, top: 259, vida: 2 },
    { id: 8, nome: 'Bosque Tranquilo', terreno: 'floresta', left: 450, top: 0, vida: 3 },
    { id: 9, nome: 'Mercado Negro', terreno: 'ruina', left: 450, top: 173, vida: 1 },
    { id: 10, nome: 'Recife', terreno: 'agua', left: 450, top: 346, vida: 3 },
    { id: 11, nome: 'Terra dos Ventos', terreno: 'deserto', left: 600, top: 86, vida: 1 },
    { id: 12, nome: 'Cidadela de Tongata', terreno: 'agua', capital: 'crustaceos', left: 600, top: 259, vida: 3 },
  ],
  // unidades comuns a todas as nações
  comuns: [
    { tipo: 'recruta', nome: 'Recruta', forca: 1, custo: 1, rot: '1' },
    { tipo: 'guerreiro', nome: 'Guerreiro', forca: 2, custo: 2, rot: '2' },
    { tipo: 'campeao', nome: 'Campeão', forca: 3, custo: 4, rot: '3' },
  ],
  rebelde: { tipo: 'rebelde', nome: 'Rebelde', forca: 1, rot: 'R' },
  chefe: { tipo: 'chefe', nome: 'Chefe Rebelde', forca: 3, rot: 'C' },
  // acampamentos: começam num par espelhado sorteado; crescem no fim de cada estação sem ataque
  paresRebeldes: [[2, 11], [3, 10], [4, 9], [5, 8], [6, 7]],
  rebeldesIniciais: 2,
  rebeldesMax: 3, // depois disso, mais uma estação sem ataque traz o Chefe
  novoAcampamento: 2, // Rebeldes do acampamento que surge no fim de cada estação
  saqueChefe: 3,
  // batalha
  vitoriaBanco: 1, // o vencedor sempre ganha isto do banco
  pilhagemAtacante: 2, // o atacante vencedor pega isto da reserva do perdedor
  pilhagemDefensor: 1, // o defensor vencedor pega isto da reserva do atacante
  saqueRebelde: 2, // vencer um acampamento (no lugar da vitória normal)
  perdaRebelde: 1, // perder para os Rebeldes
  rebeldesPorPartida: 5,
  rebeldeCartas: [
    { id: 'r1', valor: 3, nome: 'Mercenários', texto: 'Sem efeito.' },
    { id: 'r2', valor: 2, nome: 'Emboscada no Mercado', texto: 'Se o atacante perder, perde 2 Vida em vez de 1.' },
    { id: 'r3', valor: 2, nome: 'Armadilha de Sucata', texto: 'Antes da batalha, 1 unidade de força 1 do atacante sai.' },
    { id: 'r4', valor: 1, nome: 'Barricada', texto: '+1 se a região é ruína ou cidade.' },
    { id: 'r5', valor: 1, nome: 'Sabotagem', texto: 'Anula o efeito da carta do atacante (o valor dela continua).' },
    { id: 'r6', valor: 1, nome: 'Contrabando', texto: 'Se os Rebeldes vencerem, roubam 1 Vida a mais do atacante.' },
    { id: 'r7', valor: 1, nome: 'Refúgio dos Expulsos', texto: 'Se os Rebeldes perderem, o saque é de 3 Vida.' },
    { id: 'r8', valor: 0, nome: 'Grito de Liberdade', texto: '+1 para cada Rebelde na região.' },
    { id: 'r9', valor: 0, nome: 'Desertores', texto: 'Se o atacante vencer, 1 Rebelde vira um Recruta dele.' },
    { id: 'r10', valor: 0, nome: 'Fuga pelos Esgotos', texto: 'Se perderem, os Rebeldes não dão saque: fogem para uma região vizinha sem dono, se houver.' },
  ],
  inicio: ['recruta', 'recruta', 'guerreiro'],
  nacoes: {
    insetos: {
      nome: 'Insetos', papel: 'Praga', cor: '#5c6b1c', capital: 1, colheita: 2, limiteUnidades: 14,
      traco: 'Praga: ao Colher, pegam 2 fichas de cada região (até o limite de regiões), e não 1.',
      acao: { nome: 'Enxamear', custo: 1, texto: 'Pague 1 Vida e ponha 2 Larvas numa região sua com Vida; a região perde 1 de Vida.' },
      unidades: [
        { tipo: 'larva', nome: 'Larva', forca: 1, custo: null, rot: 'L', texto: 'Só por Enxamear ou pela carta Eclosão.' },
        { tipo: 'vespa', nome: 'Vespa Parasitoide', forca: 2, custo: 3, rot: 'V', texto: 'Se vencer, a unidade que o perdedor tiraria vira uma Larva sua.' },
      ],
      cartas: [
        { id: 'i1', valor: 0, nome: 'Eclosão', texto: 'Depois da batalha, ponha 2 Larvas onde suas tropas terminaram, se a região tiver Vida.' },
        { id: 'i2', valor: 1, nome: 'Enxame', texto: '+1 de força para cada 2 unidades suas na batalha.' },
        { id: 'i3', valor: 1, nome: 'Devorar', texto: 'Se vencer, tire mais 1 de Vida da região e guarde na reserva.' },
        { id: 'i4', valor: 2, nome: 'Ferrão Venenoso', texto: 'Se vencer, o perdedor tira 1 unidade a mais.' },
        { id: 'i5', valor: 3, nome: 'Maré de Quitina', texto: 'Só com 4 unidades suas na batalha; se não, vale 0.' },
      ],
    },
    crustaceos: {
      nome: 'Crustáceos', papel: 'Fortaleza e muda', cor: '#2f6f73', capital: 12, colheita: 1, limiteUnidades: 8,
      bonusDefesaAgua: 1,
      traco: 'Carapaça: +1 de força quando defendem em água ou na capital (a cidadela conta como água).',
      acao: { nome: 'Muda', custo: 1, texto: 'Pague 1 Vida e troque 1 Guerreiro seu por uma Guarda de Coral; ela tem força 0 até o fim da estação.' },
      unidades: [
        { tipo: 'guarda', nome: 'Guarda de Coral', forca: 3, custo: null, rot: 'G', texto: 'Só pela Muda. Ao perder, só é tirada se for a única unidade.' },
        { tipo: 'tamarutaca', nome: 'Tamarutaca', forca: 2, custo: 4, rot: 'T', texto: 'Quando ataca, 1 unidade de força 1 do defensor sai antes da batalha.' },
      ],
      cartas: [
        { id: 'c1', valor: 0, nome: 'Maré Alta', texto: '+2 de força se a batalha é em região de água.' },
        { id: 'c2', valor: 1, nome: 'Muralha de Coral', texto: '+2 de força se você defende.' },
        { id: 'c3', valor: 1, nome: 'Recife Vivo', texto: 'Se vencer defendendo, a região ganha +1 de Vida.' },
        { id: 'c4', valor: 2, nome: 'Pinça de Ferro', texto: 'Se vencer, o perdedor tira 1 unidade a mais.' },
        { id: 'c5', valor: 3, nome: 'Golpe da Tamarutaca', texto: 'Só com a Tamarutaca na batalha; se não, vale 0.' },
      ],
    },
  },
};

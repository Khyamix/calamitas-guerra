// Calamitas: Guerra em Orbis Fractus — conteúdo da versão 4 ("a Vida é tudo").
// Para mudar regras, cartas, unidades ou o mapa, edite só este arquivo.
window.GUERRA = {
  versao: '4.20',
  limiteUnidadesPadrao: 10, // unidades em campo por nação (cada nação pode ter o seu)
  turnosPorEstacao: [4, 4, 4, 2], // turnos de cada jogador por estação (inverno curto, só para fechar)
  regioesColher: [3, 2, 4, 3], // por estação (Estiagem no verão, Colheita no outono)
  vidaMax: 4, // Vida máxima de uma região
  mundoFracao: 0.4, // o mundo morre quando a Vida do mapa cai a 40% da inicial (ou menos)
  vidaInicialReserva: 2,
  estacoes: [
    { nome: 'Primavera', art: 'a', evento: 'Ninhada', efeito: 'Recrutar dá 1 Recruta grátis a mais.', fim: '+1 de Vida em cada região viva.', recupera: true },
    { nome: 'Verão', art: 'o', evento: 'Estiagem', efeito: 'Colher pega de até 2 regiões.', fim: '+1 de Vida em cada região viva.', recupera: true },
    { nome: 'Outono', art: 'o', evento: 'Colheita', efeito: 'Colher pega de até 4 regiões.', fim: '+1 de Vida em cada região viva.', recupera: true },
    { nome: 'Inverno', art: 'o', evento: 'Escassez', efeito: 'Marchar custa 1 Vida.', fim: 'Fim do jogo.', recupera: false },
  ],
  terrenos: {
    floresta: '#a9c793', agua: '#a6cadb', deserto: '#e8cf95', ruina: '#c4bdb1', cidade: '#cfbadb', capital: '#1f1b16',
  },
  terrenoDefensivo: ['floresta', 'cidade'], // +1 para quem defende
  // Mapa sorteado: a forma depende do número de nações; os hexágonos saem da pilha abaixo.
  mapa: {
    passoX: 150, passoY: 173, desloca: 86, hexL: 196, hexA: 170, // colunas pares descem meio hexágono
    formas: {
      2: { colunas: [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2]], capitais: [[0, 0], [4, 0]] }, // 17 hexágonos, 15 da pilha; capitais a 4 passos
      3: { colunas: [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3]], capitais: [[1, 0], [3, 3], [5, 0]] }, // 21, 18 da pilha; capitais a 4 passos
      4: { colunas: [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2]], capitais: [[1, 0], [1, 3], [5, 0], [5, 3]] }, // 24, 20 da pilha
    },
    // o sorteio se repete até a Vida perto de cada capital (vizinhos valem 1, a 2 passos valem ½)
    // diferir no máximo 1, os terrenos de defesa perto diferirem no máximo 1
    // e a Vida total do mapa ficar a até 2 da média da pilha
    equilibrio: { vidaPerto: 1, defesaPerto: 1, vidaTotal: 2, tentativas: 1500 },
  },
  // pilha de hexágonos: 4 de cada terreno; o sorteio pega os terrenos por igual
  pilha: [ // 6 de cada terreno, Vida de 1 a 4
    { nome: 'Floresta Tropical', terreno: 'floresta', vida: 4 }, { nome: 'Bosque Tranquilo', terreno: 'floresta', vida: 4 },
    { nome: 'Mata dos Esporos', terreno: 'floresta', vida: 3 }, { nome: 'Selva de Fungos', terreno: 'floresta', vida: 3 },
    { nome: 'Floresta de Musgo', terreno: 'floresta', vida: 2 }, { nome: 'Bosque das Cigarras', terreno: 'floresta', vida: 2 },
    { nome: 'Manguezal', terreno: 'agua', vida: 4 }, { nome: 'Recife', terreno: 'agua', vida: 3 },
    { nome: 'Delta Salobro', terreno: 'agua', vida: 3 }, { nome: 'Lagoa Salgada', terreno: 'agua', vida: 2 },
    { nome: 'Corredeira', terreno: 'agua', vida: 2 }, { nome: 'Lago Turvo', terreno: 'agua', vida: 1 },
    { nome: 'Ruínas Reconstruídas', terreno: 'cidade', vida: 4 }, { nome: 'Vila dos Expulsos', terreno: 'cidade', vida: 3 },
    { nome: 'Porto Antigo', terreno: 'cidade', vida: 2 }, { nome: 'Bairro Alto', terreno: 'cidade', vida: 2 },
    { nome: 'Estação Abandonada', terreno: 'cidade', vida: 1 }, { nome: 'Torre do Relógio', terreno: 'cidade', vida: 1 },
    { nome: 'Pedra Solar', terreno: 'ruina', vida: 3 }, { nome: 'Mercado Negro', terreno: 'ruina', vida: 2 },
    { nome: 'Usina Partida', terreno: 'ruina', vida: 2 }, { nome: 'Zona Radioativa', terreno: 'ruina', vida: 1 },
    { nome: 'Ponte Caída', terreno: 'ruina', vida: 1 }, { nome: 'Ferro-Velho', terreno: 'ruina', vida: 1 },
    { nome: 'Oásis Partido', terreno: 'deserto', vida: 3 }, { nome: 'Salinas', terreno: 'deserto', vida: 2 },
    { nome: 'Desfiladeiro', terreno: 'deserto', vida: 1 }, { nome: 'Terra dos Ventos', terreno: 'deserto', vida: 1 },
    { nome: 'Dunas de Vidro', terreno: 'deserto', vida: 1 }, { nome: 'Vale das Ossadas', terreno: 'deserto', vida: 1 },
  ],
  // unidades comuns a todas as nações
  comuns: [
    { tipo: 'recruta', nome: 'Recruta', forca: 1, custo: 1, rot: '1' },
    { tipo: 'guerreiro', nome: 'Guerreiro', forca: 2, custo: 2, rot: '2' },
    { tipo: 'campeao', nome: 'Campeão', forca: 3, custo: 4, rot: '3' },
  ],
  rebelde: { tipo: 'rebelde', nome: 'Rebelde', forca: 1, rot: 'R' },
  chefe: { tipo: 'chefe', nome: 'Chefe Rebelde', forca: 3, rot: 'C' },
  // acampamentos: um por capital, a 1 ou 2 passos dela e mais perto dela que das outras; crescem no fim de cada estação sem ataque
  rebeldesDistancia: [1, 2],
  rebeldesIniciais: 2,
  rebeldesMax: 3, // depois disso, mais uma estação sem ataque traz o Chefe
  novoAcampamento: 2, // Rebeldes do acampamento que surge no fim de cada estação
  saqueChefe: 3,
  // batalha
  // território: Tributo no fim da estação (regiões dominadas, vivas, não colhidas) e Apoio na defesa
  limiteRegiao: 4, limiteCapital: 6, // unidades de uma nação por região (a própria capital aceita 6)
  tetoTributo: 3, apoioMax: 2, flancoMax: 2, // flanco: +1 por região de origem do ataque além da primeira
  vitoriaBanco: 1, // o vencedor sempre ganha isto do banco
  pilhagemAtacante: 2, // o atacante vencedor pega isto da reserva do perdedor
  pilhagemDefensor: 2, // o defensor vencedor pega isto da reserva do atacante
  unidadesPerdaAtacante: 2, // atacante que perde tira isto de unidades
  unidadesPerdaDefensor: 1, // defensor que perde tira isto de unidades
  unidadesPerdaVazia: 1, // atacante que perde para um território vazio
  saqueCapital: 0.5, // capital invadida: o atacante leva metade da reserva de quem perdeu (no mínimo a pilhagem)
  saqueRebelde: 2, // vencer um acampamento (no lugar da vitória normal)
  perdaRebelde: 2, // perder para os Rebeldes (Vida da reserva)
  rebeldesPorPartida: 5,
  rebeldeCartas: [
    { id: 'r1', valor: 3, nome: 'Mercenários', texto: 'Sem efeito.' },
    { id: 'r2', valor: 2, nome: 'Emboscada no Mercado', texto: 'Se o atacante perder, tira 1 unidade a mais.' },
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
      nome: 'Insetos', papel: 'Praga', cor: '#5c6b1c', capitalNome: 'Formigueiro Profundo', capitalTerreno: 'floresta', colheita: 2, limiteUnidades: 14,
      traco: 'Praga: ao Colher, pegam 2 fichas de cada região (até o limite de regiões), e não 1.',
      acao: { nome: 'Enxamear', custo: 1, texto: 'Pague 1 Vida e ponha 2 Larvas numa região sua com Vida; a região perde 1 de Vida.', vazio: 'Nenhuma região sua com Vida fora da capital.', nota: 'tira 1 de Vida da região e põe 2 Larvas lá' },
      unidades: [
        { tipo: 'larva', nome: 'Larva', forca: 1, custo: null, rot: 'L', texto: 'Só por Enxamear ou pela carta Eclosão.' },
        { tipo: 'vespa', nome: 'Vespa Parasitoide', forca: 2, custo: 3, rot: 'V', texto: 'Se vencer, 1 unidade que o perdedor tira vira uma Larva sua.' },
      ],
      // adaptações: compradas com Vida (gasta o turno), uma vez cada, valem até o fim da partida
      adaptacoes: [
        { id: 'asas', nome: 'Asas', custo: 3, texto: 'As Vespas andam até 2 regiões por Marcha.' },
        { id: 'feromonio', nome: 'Feromônio', custo: 2, texto: 'Enxamear também vale numa região viva sem dono vizinha a uma sua; as Larvas a dominam.' },
        { id: 'sentinelas', nome: 'Sentinelas', custo: 2, texto: '+1 de força quando defendem numa região com Larva sua.' },
      ],
      cartas: [
        { id: 'i1', valor: 0, nome: 'Eclosão', texto: '+1 para cada Larva sua na batalha. Se vencer, ponha 2 Larvas na região, se ela tiver Vida.' },
        { id: 'i2', valor: 1, nome: 'Enxame', texto: 'Só atacando: +1 de força para cada 2 unidades suas na batalha.' },
        { id: 'i3', valor: 1, nome: 'Devorar', texto: 'Se vencer, tire mais 1 de Vida da região e guarde na reserva.' },
        { id: 'i4', valor: 2, nome: 'Ferrão Venenoso', texto: 'Se vencer, 1 unidade que o perdedor tira vira uma Larva sua.' },
        { id: 'i5', valor: 3, nome: 'Maré de Quitina', texto: 'Só com 3 ou mais unidades suas na batalha; se não, vale 0.' },
      ],
    },
    crustaceos: {
      nome: 'Crustáceos', papel: 'Fortaleza e muda', cor: '#2f6f73', capitalNome: 'Cidadela de Tongata', capitalTerreno: 'agua', precisaAgua: true, colheita: 1, limiteUnidades: 8,
      bonusDefesaAgua: 1, capitalColher: 2, // a capital rende 2 ao Colher (os Insetos, 1)
      traco: 'Carapaça: +1 de força quando defendem em água ou na capital (a cidadela conta como água).',
      acao: { nome: 'Muda', custo: 1, texto: 'Pague 1 Vida e troque 1 Guerreiro seu por uma Guarda de Coral; ela tem força 0 até o fim da estação.', vazio: 'Nenhum Guerreiro seu em campo.', nota: 'troca 1 Guerreiro por uma Guarda de Coral em muda (força 0 até o fim da estação)' },
      unidades: [
        { tipo: 'guarda', nome: 'Guarda de Coral', forca: 3, custo: null, rot: 'G', texto: 'Só pela Muda (força 0 até o fim da estação). Ao perder, só é tirada se for a única unidade.' },
        { tipo: 'tamarutaca', nome: 'Tamarutaca', forca: 2, custo: 4, rot: 'T', texto: 'Quando ataca, 1 unidade de força 1 do defensor sai antes da batalha.' },
      ],
      adaptacoes: [
        { id: 'exoesqueleto', nome: 'Exoesqueleto', custo: 2, texto: 'A Guarda de Coral sai da Muda com força 1, e não 0.' },
        { id: 'correnteza', nome: 'Correnteza', custo: 3, texto: 'Unidades que começam a Marcha em água (ou na capital) andam até 2 regiões.' },
        { id: 'mareviva', nome: 'Maré Viva', custo: 3, texto: 'No fim das estações que recuperam Vida, as regiões de água que você domina ganham +1 a mais (máximo 4).' },
      ],
      cartas: [
        { id: 'c1', valor: 0, nome: 'Maré Alta', texto: '+2 de força se a batalha é em região de água ou vizinha a uma.' },
        { id: 'c2', valor: 1, nome: 'Muralha de Coral', texto: '+1 de força se você defende com 2 ou mais unidades suas.' },
        { id: 'c3', valor: 1, nome: 'Recife Vivo', texto: 'Se vencer defendendo, a região ganha +1 de Vida.' },
        { id: 'c4', valor: 2, nome: 'Pinça de Ferro', texto: 'Se vencer defendendo, o atacante tira 1 unidade a mais.' },
        { id: 'c5', valor: 3, nome: 'Golpe da Tamarutaca', texto: 'Só com a Tamarutaca na batalha; se não, vale 0.' },
      ],
    },
    aracnideos: {
      nome: 'Aracnídeos', papel: 'Emboscada e oportunismo', cor: '#6b2d5c', capitalNome: 'Grande Teia', capitalTerreno: 'ruina', colheita: 1, limiteUnidades: 10, teias: 3,
      traco: 'Teias: quem entra numa região com teia sua perde 1 unidade de força 1 ou 2, à escolha dele, e a teia se desfaz. Unidades de força 3 ou mais rasgam a teia: se só elas entraram, ninguém morre. No máximo 3 teias.',
      acao: { nome: 'Tecer', custo: 1, texto: 'Pague 1 Vida e ponha 1 teia numa região que você domina ou onde tem unidade, sem inimigos e sem teia.', vazio: 'Nenhuma região possível (ou já há teias demais).', nota: 'põe 1 teia lá' },
      unidades: [
        { tipo: 'tecela', nome: 'Tecelã', forca: 1, custo: 3, rot: 'Te', texto: 'Sempre que você conclui uma Marcha, cada Tecelã põe 1 teia grátis onde está, se não houver teia nem inimigos (respeitando o máximo).' },
        { tipo: 'escorpiao', nome: 'Escorpião', forca: 3, custo: 4, rot: 'E', texto: 'Se vencer, quem perdeu não recupera carta (veneno).' },
      ],
      adaptacoes: [
        { id: 'teiagrossa', nome: 'Teia Grossa', custo: 2, texto: 'Até 5 teias no mapa, e não 3.' },
        { id: 'sedafarta', nome: 'Seda Farta', custo: 3, texto: 'Tecer não custa Vida (ainda gasta o turno).' },
        { id: 'tocaia', nome: 'Tocaia', custo: 2, texto: '+1 de força quando defendem numa região com teia sua ou vizinha a uma.' },
      ],
      cartas: [
        { id: 'a1', valor: 0, nome: 'Emboscada', texto: '+3 se o atacante perdeu uma unidade para uma teia nesta região neste turno.' },
        { id: 'a2', valor: 1, nome: 'Fuga pelos Fios', texto: 'Se perder, tira 1 unidade a menos e pode recuar para qualquer região sua.' },
        { id: 'a3', valor: 1, nome: 'Seda Pegajosa', texto: 'Se vencer, quem perdeu não recua: todas as unidades dele na região saem.' },
        { id: 'a4', valor: 2, nome: 'Oportunista', texto: '+1 se o adversário tem mais Vida na reserva que você.' },
        { id: 'a5', valor: 3, nome: 'Lua Cheia', texto: 'Só com teia sua nesta região ou numa vizinha; se não, vale 1.' },
      ],
    },
    mamiferos: {
      nome: 'Mamíferos', papel: 'Força bruta em bando', cor: '#8a5a2b', capitalNome: 'Toca de Primus', capitalTerreno: 'floresta', colheita: 1, limiteUnidades: 10, bando: true,
      traco: 'Bando: +1 de força quando têm 3 ou mais unidades na batalha (o Lobo conta como 2).',
      acao: { nome: 'Pastorear', custo: 0, texto: 'Pegue 1 Vida do banco por uma região sua, sem inimigos, que tenha só 1 de Vida, sem tirar a ficha. Não custa Vida.', vazio: 'Nenhuma região sua com só 1 de Vida.', nota: 'dá +1 Vida do banco sem tirar a ficha' },
      unidades: [
        { tipo: 'lobo', nome: 'Lobo da Matilha', forca: 1, custo: 1, rot: 'Lo', texto: 'Conta como 2 unidades para o Bando.' },
        { tipo: 'elefante', nome: 'Elefante Matriarca', forca: 3, custo: 4, rot: 'El', texto: 'Quando defende e perde, nenhuma unidade sua sai: todas recuam (a matriarca protege o bando).' },
      ],
      adaptacoes: [
        { id: 'matilha', nome: 'Matilha', custo: 2, texto: 'Cada compra de Lobo traz 2 Lobos.' },
        { id: 'pastolargo', nome: 'Pasto Largo', custo: 2, texto: 'Pastorear vale em regiões suas com até 2 de Vida.' },
        { id: 'migracao', nome: 'Migração', custo: 3, texto: 'Quando 3 ou mais unidades suas saem da mesma região, elas andam até 2 regiões.' },
      ],
      cartas: [
        { id: 'm1', valor: 0, nome: 'Estouro da Manada', texto: '+1 para cada unidade sua acima de 2 na batalha.' },
        { id: 'm2', valor: 1, nome: 'Uivo', texto: '+1 se você ataca.' },
        { id: 'm3', valor: 1, nome: 'Rugido', texto: 'Anula o efeito da carta do adversário (o valor dela continua).' },
        { id: 'm4', valor: 2, nome: 'Presas', texto: 'Se vencer, a pilhagem é 1 Vida maior.' },
        { id: 'm5', valor: 3, nome: 'Fúria de Primus', texto: 'Sem efeito.' },
      ],
    },
  },
};

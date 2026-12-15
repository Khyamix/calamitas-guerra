// Calamitas: Guerra em Orbis Fractus — conteúdo da versão 4 ("a Vida é tudo").
// Para mudar regras, cartas, unidades ou o mapa, edite só este arquivo.
window.GUERRA = {
  versao: '5.5',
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
      2: { colunas: [[0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2]], capitais: [[0, 1], [6, 1]] }, // 21 hexágonos; capitais a 6 passos
      3: { colunas: [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2]], capitais: [[1, 0], [3, 3], [5, 0]] }, // 26
      4: { colunas: [[0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3]], capitais: [[1, 0], [1, 4], [5, 0], [5, 4]] }, // 31
    },
    // o sorteio se repete até a Vida perto de cada capital (vizinhos valem 1, a 2 passos valem ½)
    // diferir no máximo 1, os terrenos de defesa perto diferirem no máximo 1
    // e a Vida total do mapa ficar a até 2 da média da pilha
    equilibrio: { vidaPerto: 1, defesaPerto: 1, vidaTotal: 2, tentativas: 1500 },
  },
  // pilha de hexágonos: 4 de cada terreno; o sorteio pega os terrenos por igual
  pilha: [ // 8 de cada terreno, Vida de 1 a 4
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
    { nome: 'Raízes Antigas', terreno: 'floresta', vida: 3 }, { nome: 'Clareira Viva', terreno: 'floresta', vida: 2 },
    { nome: 'Estuário', terreno: 'agua', vida: 3 }, { nome: 'Brejo Fundo', terreno: 'agua', vida: 2 },
    { nome: 'Praça Vazia', terreno: 'cidade', vida: 3 }, { nome: 'Viaduto Partido', terreno: 'cidade', vida: 2 },
    { nome: 'Fábrica Morta', terreno: 'ruina', vida: 2 }, { nome: 'Cemitério de Trens', terreno: 'ruina', vida: 1 },
    { nome: 'Mar de Sal', terreno: 'deserto', vida: 2 }, { nome: 'Cânion Seco', terreno: 'deserto', vida: 1 },
  ],
  // unidades comuns a todas as nações
  comuns: [
    { tipo: 'recruta', nome: 'Recruta', forca: 1, custo: 1, rot: '1' },
    { tipo: 'guerreiro', nome: 'Guerreiro', forca: 2, custo: 2, rot: '2' },
    { tipo: 'campeao', nome: 'Campeão', forca: 3, custo: 3, rot: '3' },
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
  pontosAdaptacao: 2,
  // capital: saque fixo (ou a pilhagem normal, se maior), defesa fixa e bônus para retomar a própria
  saqueCapitalFixo: 3, defesaCapital: 1, retomadaCapital: 2,
  // objetivos de estação: um por estação, sorteados no início; valem pontos numa trilha à parte (não são Vida)
  pontosObjetivo: [2, 2, 2, 3], // inverno vale 3; empate: 1 para cada empatado
  objetivos: [
    { id: 'matas', nome: 'Senhor das Matas', texto: 'Quem domina mais florestas.' },
    { id: 'mar', nome: 'Mar Aberto', texto: 'Quem domina mais regiões de água.' },
    { id: 'pedra', nome: 'Coração de Pedra', texto: 'Quem domina mais cidades.' },
    { id: 'areia', nome: 'Areia e Pó', texto: 'Quem domina mais desertos e ruínas.' },
    { id: 'arrasada', nome: 'Terra Arrasada', texto: 'Quem domina mais regiões mortas.' },
    { id: 'jardim', nome: 'Jardineiro', texto: 'Quem tem mais Vida somada nas regiões que domina.' },
    { id: 'expansao', nome: 'Expansão', texto: 'Quem dominou mais regiões novas nesta estação.' },
    { id: 'sangue', nome: 'Sangue', texto: 'Quem venceu mais batalhas nesta estação.' },
    { id: 'cacada', nome: 'Caçada aos Rebeldes', texto: 'Quem venceu mais batalhas contra Rebeldes nesta estação.' },
    { id: 'fronteira', nome: 'Fronteira', texto: 'Quem domina mais regiões vizinhas a regiões de outra nação.' },
    { id: 'cerco', nome: 'Cerco', texto: 'Quem tem mais unidades vizinhas a capitais inimigas.' },
    { id: 'hoste', nome: 'Hoste', texto: 'Quem tem mais força somada em campo.' },
    { id: 'pacto', nome: 'Pacto com o Mundo', texto: 'Quem colheu menos vezes nesta estação.' },
  ],
  // locais especiais: sorteados no mapa, longe das capitais e à mesma distância delas (diferença de no máximo 1)
  locaisPorMesa: { 2: 3, 3: 4, 4: 4 },
  locais: [
    { id: 'nascente', nome: 'Nascente', simbolo: '≈', texto: 'Colher aqui rende +1, sem tirar ficha a mais.' },
    { id: 'forte', nome: 'Forte', simbolo: '▲', texto: '+2 de força para quem defende aqui.' },
    { id: 'passagem', nome: 'Passagem', simbolo: '»', texto: 'Unidades que começam a Marcha aqui andam até 2 regiões.' },
    { id: 'mercado', nome: 'Mercado', simbolo: '◆', texto: '+1 de Tributo para quem domina, mesmo acima do teto.' },
    { id: 'santuario', nome: 'Santuário', simbolo: '✦', texto: '3 pontos no fim do jogo para quem domina.' },
  ],
  pontosSantuario: 3,
  pontoDominio: 1,
  acoesPorTurno: 2,
  passosMarcha: 1, // Marchar pode ser feita 2 vezes no turno
  defesaVazia: 1, defesaVaziaInverno: 2, // território sem unidades se defende com isto + apoio + carta
  limiteRegiao: 4, limiteCapital: 6, // unidades de uma nação por região (a própria capital aceita 6)
  tetoTributo: 4, apoioMax: 2, flancoMax: 2, // flanco: +1 por região de origem do ataque além da primeira
  vitoriaBanco: 1, // o vencedor sempre ganha isto do banco
  pilhagemAtacante: 2, // o atacante vencedor pega isto da reserva do perdedor
  pilhagemDefensor: 2, // o defensor vencedor pega isto da reserva do atacante
  unidadesPerdaAtacante: 1, // atacante que perde tira isto de unidades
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
      // adaptações: compradas com Vida (conta como ação), uma vez cada, valem até o fim da partida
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
      acao: { livre: true, nome: 'Muda', custo: 1, texto: 'Pague 1 Vida e troque 1 Guerreiro seu por uma Guarda de Coral; ela tem força 0 até o fim do seu próximo turno.', vazio: 'Nenhum Guerreiro seu em campo.', nota: 'troca 1 Guerreiro por uma Guarda de Coral em muda (força 0 até o fim do seu próximo turno)' },
      unidades: [
        { tipo: 'guarda', nome: 'Guarda de Coral', forca: 3, custo: null, rot: 'G', texto: 'Só pela Muda (força 0 até o fim do seu próximo turno). Ao perder, só é tirada se for a única unidade.' },
        { tipo: 'tamarutaca', nome: 'Tamarutaca', forca: 2, custo: 4, rot: 'T', texto: 'Quando ataca, 1 unidade de força 1 do defensor sai antes da batalha.' },
      ],
      adaptacoes: [
        { id: 'exoesqueleto', nome: 'Exoesqueleto', custo: 2, texto: 'Em muda, a Guarda de Coral tem força 1, e não 0.' },
        { id: 'correnteza', nome: 'Correnteza', custo: 3, texto: 'Unidades que começam a Marcha em água andam até 2 regiões.' },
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
      acao: { livre: true, nome: 'Tecer', custo: 1, texto: 'Pague 1 Vida e ponha 1 teia numa região que você domina ou onde tem unidade, sem inimigos e sem teia.', vazio: 'Nenhuma região possível (ou já há teias demais).', nota: 'põe 1 teia lá' },
      unidades: [
        { tipo: 'tecela', nome: 'Tecelã', forca: 1, custo: 3, rot: 'Te', texto: 'Sempre que você conclui uma Marcha, cada Tecelã põe 1 teia grátis onde está, se não houver teia nem inimigos (respeitando o máximo).' },
        { tipo: 'escorpiao', nome: 'Escorpião', forca: 3, custo: 4, rot: 'E', texto: 'Se vencer, quem perdeu não recupera carta (veneno).' },
      ],
      adaptacoes: [
        { id: 'teiagrossa', nome: 'Teia Grossa', custo: 2, texto: 'Até 5 teias no mapa, e não 3.' },
        { id: 'sedafarta', nome: 'Seda Farta', custo: 3, texto: 'Tecer não custa Vida.' },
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
      acao: { livre: true, nome: 'Pastorear', custo: 0, texto: 'Pegue 1 Vida do banco por uma região sua, sem inimigos, que tenha só 1 de Vida, sem tirar a ficha. Não custa Vida.', vazio: 'Nenhuma região sua com só 1 de Vida.', nota: 'dá +1 Vida do banco sem tirar a ficha' },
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
    repteis: {
      nome: 'Répteis', papel: 'Sol, sangue-frio e maldições', cor: '#b5651d', capitalNome: 'Templo do Sol', capitalTerreno: 'deserto', colheita: 1, limiteUnidades: 10,
      traco: 'Sangue-frio: +1 de força no verão e em região de deserto; −1 no inverno.',
      acao: { livre: true, nome: 'Amaldiçoar', custo: 1, texto: 'Pague 1 Vida e ponha 1 maldição numa região de outra nação vizinha a uma sua. Enquanto amaldiçoada, ela não paga Tributo ao dono; no fim da estação perde 1 de Vida, que vai para a sua reserva, e a maldição sai.', vazio: 'Nenhuma região de outra nação vizinha a uma sua.', nota: 'põe 1 maldição lá' },
      unidades: [
        { tipo: 'crocodilo', nome: 'Crocodilo', forca: 3, custo: 4, rot: 'Cr', texto: '+1 de força em região de água.' },
        { tipo: 'tartus', nome: 'Ancião Tartus', forca: 1, custo: 3, rot: 'AT', texto: 'Enquanto estiver no mapa, o dono não pode Colher as regiões que você amaldiçoou.' },
      ],
      adaptacoes: [
        { id: 'ovossol', nome: 'Ovos ao Sol', custo: 2, texto: 'No verão, cada compra no Recrutar custa 1 a menos (mínimo 1).' },
        { id: 'couraca', nome: 'Couraça', custo: 3, texto: 'O −1 do inverno não vale.' },
        { id: 'peconha', nome: 'Peçonha', custo: 2, texto: 'A maldição tira 2 de Vida (e você ganha 2), e não 1.' },
      ],
      cartas: [
        { id: 'e1', valor: 0, nome: 'Banho de Sol', texto: '+2 no verão ou em região de deserto.' },
        { id: 'e2', valor: 1, nome: 'Camuflagem', texto: 'Se perder, tira 1 unidade a menos.' },
        { id: 'e3', valor: 1, nome: 'Bote da Serpente', texto: 'Se vencer, ponha 1 maldição grátis numa região de quem perdeu vizinha a esta.' },
        { id: 'e4', valor: 2, nome: 'Maldição Antiga', texto: 'A região perde 1 de Vida a mais, e o adversário tem −1 de força.' },
        { id: 'e5', valor: 3, nome: 'Mordida do Crocodilo', texto: 'Só com o Crocodilo na batalha; se não, vale 1.' },
      ],
    },
    anfibios: {
      nome: 'Anfíbios', papel: 'Bioindicador, chuva e metamorfose', cor: '#2e8b57', capitalNome: 'Lagoa Mãe', capitalTerreno: 'agua', precisaAgua: true, colheita: 1, limiteUnidades: 10,
      traco: 'Bioindicador: +1 de força em região com 3 ou mais de Vida; −1 em região com 1 ou menos. Imunes à Telepatia dos Moluscos.',
      acao: { nome: 'Chamar a Chuva', custo: 1, texto: 'Pague 1 Vida e dê +2 de Vida a uma região viva de água ou floresta (máximo 4).', vazio: 'Nenhuma região viva de água ou floresta.', nota: 'dá +2 de Vida à região' },
      unidades: [
        { tipo: 'girino', nome: 'Girino', forca: 0, custo: 2, rot: 'Gi', texto: 'No fim da estação, se estiver em água, vira um Guerreiro (metamorfose).' },
        { tipo: 'assassino', nome: 'Assassino de Amaguzã', forca: 1, custo: 3, rot: 'As', texto: 'Quando ataca, a unidade mais forte do defensor não conta na força.' },
      ],
      adaptacoes: [
        { id: 'metamorfose', nome: 'Metamorfose Rápida', custo: 2, texto: 'O Girino vira Guerreiro em qualquer região viva, não só em água.' },
        { id: 'chuvafarta', nome: 'Chuva Farta', custo: 3, texto: 'Chamar a Chuva não custa Vida (ainda conta como ação).' },
        { id: 'peleumida', nome: 'Pele Úmida', custo: 2, texto: 'O −1 do Bioindicador não vale.' },
      ],
      cartas: [
        { id: 'f1', valor: 0, nome: 'Névoa', texto: 'A batalha é cancelada: o atacante volta para onde estava e ninguém perde nada.' },
        { id: 'f2', valor: 1, nome: 'Língua Rápida', texto: 'Se vencer, recupere 1 carta usada (não esta).' },
        { id: 'f3', valor: 1, nome: 'Pele Venenosa', texto: 'Se perder, quem venceu também tira 1 unidade.' },
        { id: 'f4', valor: 2, nome: 'Monge-Sapo', texto: '+1 se a região tem 2 ou mais de Vida.' },
        { id: 'f5', valor: 3, nome: 'Tempestade', texto: 'Só em água ou floresta; se não, vale 1.' },
      ],
    },
    peixes: {
      nome: 'Peixes', papel: 'Predadores que saíram da água', cor: '#1f5fa8', capitalNome: 'Fossa Abissal', capitalTerreno: 'agua', precisaAgua: true, colheita: 1, limiteUnidades: 10,
      traco: 'Cardume: na água, +1 de força para cada 2 unidades; fora da água, −1 de força.',
      acao: { livre: true, nome: 'Rio Abaixo', custo: 0, semAlvo: true, texto: 'Neste turno, até 3 unidades suas que estão em água podem ir para qualquer outra região de água (os rios ligam todas). Depois, conclua a Marcha.', vazio: '', nota: 'abre a correnteza' },
      unidades: [
        { tipo: 'tubarao', nome: 'Tubarão', forca: 3, custo: 4, rot: 'Tu', texto: 'Fora da água, tem força 1.' },
        { tipo: 'poraque', nome: 'Poraquê', forca: 1, custo: 2, rot: 'Po', texto: 'Choque: enquanto ele está na batalha, o adversário tem −1 de força.' },
      ],
      adaptacoes: [
        { id: 'guelras', nome: 'Guelras', custo: 3, texto: 'O −1 fora da água não vale.' },
        { id: 'desova', nome: 'Desova', custo: 2, texto: 'As unidades recrutadas podem nascer em qualquer região de água que você domina.' },
        { id: 'riocheio', nome: 'Rio Cheio', custo: 2, texto: 'Rio Abaixo move até 5 unidades.' },
      ],
      cartas: [
        { id: 'p1', valor: 0, nome: 'Frenesi', texto: '+2 se o adversário tem menos unidades na batalha que você.' },
        { id: 'p2', valor: 1, nome: 'Contracorrente', texto: '+2 se você defende em água.' },
        { id: 'p3', valor: 1, nome: 'Mordida Voraz', texto: 'Se vencer, quem perdeu tira 1 unidade a mais.' },
        { id: 'p4', valor: 2, nome: 'Descarga', texto: 'O adversário tem −1 de força.' },
        { id: 'p5', valor: 3, nome: 'Megalodonte', texto: 'Só em água; se não, vale 1.' },
      ],
    },
    moluscos: {
      nome: 'Moluscos', papel: 'Telepatia e manipulação', cor: '#c2185b', capitalNome: 'Concha Primeva', capitalTerreno: 'agua', precisaAgua: true, colheita: 1, limiteUnidades: 10, telepatia: true,
      traco: 'Telepatia: na batalha, o adversário escolhe a carta primeiro e ela é revelada; só depois os Moluscos escolhem. Não funciona contra os Anfíbios. Por isso as cartas somam 5.',
      acao: { livre: true, nome: 'Controle Mental', custo: 2, texto: 'Pague 2 Vida e mova 1 unidade inimiga de força 1, vizinha a uma região sua, para outra região vizinha a ela, sem batalha.', vazio: 'Nenhuma unidade inimiga de força 1 vizinha a uma região sua.', nota: 'move a unidade inimiga' },
      unidades: [
        { tipo: 'polvo', nome: 'Polvo Cefalus', forca: 1, custo: 2, rot: 'Pv', texto: 'Quando seu lado perde, nunca é a unidade tirada (tinta).' },
        { tipo: 'kraken', nome: 'Kraken', forca: 3, custo: 5, rot: 'Kr', texto: 'Só entra em água. Ao entrar numa batalha, o adversário tira 1 unidade antes.' },
      ],
      adaptacoes: [
        { id: 'mentecoletiva', nome: 'Mente Coletiva', custo: 3, texto: 'Controle Mental custa 1 Vida.' },
        { id: 'cromatoforos', nome: 'Cromatóforos', custo: 2, texto: 'Polvos têm +1 de força quando defendem.' },
        { id: 'ventosas', nome: 'Ventosas', custo: 2, texto: 'O Kraken também entra em regiões vizinhas à água.' },
      ],
      cartas: [
        { id: 'o1', valor: 0, nome: 'Tinta', texto: 'Se perder, quem venceu não leva pilhagem.' },
        { id: 'o2', valor: 1, nome: 'Concha', texto: '+1 se você defende.' },
        { id: 'o3', valor: 1, nome: 'Tentáculos', texto: '+1 em água.' },
        { id: 'o4', valor: 1, nome: 'Corrente Fria', texto: 'O adversário não ganha bônus de terreno, Apoio nem Flanco nesta batalha.' },
        { id: 'o5', valor: 2, nome: 'Kraken Desperto', texto: 'Só com o Kraken na batalha; se não, vale 0.' },
      ],
    },
    aves: {
      nome: 'Aves', papel: 'Mediadoras e dispersoras', cor: '#c99a06', capitalNome: 'Ninho dos Picos', capitalTerreno: 'floresta', colheita: 1, limiteUnidades: 10, voo: 2,
      traco: 'Voo: as Aves marcham até 2 regiões, passando por cima de inimigos e teias.',
      acao: { nome: 'Semear', custo: 1, semAlvo: true, texto: 'Pague 1 Vida e dê +1 de Vida a até 2 regiões vivas onde há Aves (máximo 4); a mesa escolhe as de menos Vida.', vazio: 'Nenhuma região viva com Aves.', nota: 'semeia' },
      unidades: [
        { tipo: 'arara', nome: 'Arara Semeadora', forca: 1, custo: 2, rot: 'Ar', texto: 'No fim da estação, a região viva onde ela está ganha +1 de Vida.' },
        { tipo: 'condor', nome: 'Condor dos Andes', forca: 3, custo: 4, rot: 'Co', texto: '+1 de força quando ataca.' },
      ],
      adaptacoes: [
        { id: 'termicas', nome: 'Correntes Térmicas', custo: 2, texto: 'As Aves marcham até 3 regiões.' },
        { id: 'ninhal', nome: 'Ninhal', custo: 3, texto: 'Semear vale para até 3 regiões.' },
        { id: 'plumagem', nome: 'Plumagem', custo: 2, texto: '+1 de força quando defendem em floresta.' },
      ],
      cartas: [
        { id: 'v1', valor: 0, nome: 'Trégua', texto: 'Só defendendo: a batalha é cancelada e o atacante volta para onde estava.' },
        { id: 'v2', valor: 1, nome: 'Mergulho', texto: '+2 se alguma unidade sua chegou voando 2 ou mais regiões nesta marcha.' },
        { id: 'v3', valor: 1, nome: 'Revoada', texto: 'Se perder, não tira unidade: todas recuam.' },
        { id: 'v4', valor: 2, nome: 'Sementes ao Vento', texto: 'Se vencer, a região não perde Vida pela batalha.' },
        { id: 'v5', valor: 3, nome: 'Fortaleza nas Nuvens', texto: 'Só defendendo; se não, vale 1.' },
      ],
    },
    humanos: {
      nome: 'Humanos', papel: 'Tecnologia que polui', cor: '#5d6d7e', capitalNome: 'Arcologia', capitalTerreno: 'cidade', colheita: 1, limiteUnidades: 10, maquinas: true,
      traco: 'Máquinas: ao Colher, não tiram fichas das regiões (a Vida vem do banco). No fim de cada estação, cada região que dominam perde 1 de Vida (poluição). A capital não polui.',
      acao: { livre: true, nome: 'Desembarque', custo: 1, texto: 'Pague 1 Vida e escolha uma região sua ou sem dono, sem inimigos, em qualquer lugar: neste turno de Recrutar, até 2 unidades comuns nascem lá.', vazio: 'Nenhuma região possível.', nota: 'abre o desembarque (recrute em seguida)' },
      unidades: [
        { tipo: 'droide', nome: 'Droide', forca: 1, custo: 1, rot: 'Dr', texto: 'Só sai por derrota em batalha: teia, cartas e habilidades não o tiram.' },
        { tipo: 'mecha', nome: 'Mecha de Assalto', forca: 4, custo: 6, rot: 'Me', texto: 'Não entra em floresta.' },
      ],
      adaptacoes: [
        { id: 'filtros', nome: 'Filtros', custo: 3, texto: 'A poluição nunca tira a última ficha de uma região.' },
        { id: 'linha', nome: 'Linha de Montagem', custo: 2, texto: 'Cada compra de Droide traz 2 Droides.' },
        { id: 'baseavancada', nome: 'Base Avançada', custo: 2, texto: 'Desembarque não custa Vida.' },
      ],
      cartas: [
        { id: 'h1', valor: 0, nome: 'Escudo de Energia', texto: 'Se perder, não tira unidade (o recuo vale).' },
        { id: 'h2', valor: 1, nome: 'Drone Batedor', texto: '+1 se você tem um Droide na batalha.' },
        { id: 'h3', valor: 1, nome: 'Artilharia', texto: 'Ao revelar, 1 unidade inimiga de força 1 sai antes da conta.' },
        { id: 'h4', valor: 2, nome: 'Plasma', texto: 'Se vencer, quem perdeu tira 1 unidade a mais.' },
        { id: 'h5', valor: 3, nome: 'Samurai Hack', texto: 'Sem efeito.' },
      ],
    },
    mutantes: {
      nome: 'Mutantes', papel: 'Contaminação e acolhida', cor: '#6fa31c', capitalNome: 'Cratera Verde', capitalTerreno: 'ruina', colheita: 1, limiteUnidades: 10, contaminacao: 1,
      traco: 'Contaminação: ao Colher, pegam 1 Vida do banco por região morta que dominam (contando no limite de regiões).',
      acao: { nome: 'Mutar', custo: 1, texto: 'Pague 1 Vida e troque 1 unidade comum sua pela seguinte (Recruta vira Guerreiro; Guerreiro vira Campeão).', vazio: 'Nenhuma unidade comum para mutar.', nota: 'muta a unidade' },
      unidades: [
        { tipo: 'hibrido', nome: 'Híbrido', forca: 1, custo: 2, rot: 'Hi', texto: 'Marcha até 2 regiões (asas).' },
        { tipo: 'colosso', nome: 'Colosso Radioativo', forca: 4, custo: 5, rot: 'Cl', texto: 'No fim da estação, a região onde está perde 1 de Vida.' },
      ],
      adaptacoes: [
        { id: 'simbiose', nome: 'Simbiose', custo: 2, texto: 'Mutar não custa Vida (ainda conta como ação).' },
        { id: 'terraarrasada', nome: 'Terra Arrasada', custo: 3, texto: 'A Contaminação pega 2 de cada região morta.' },
        { id: 'ninhotoxico', nome: 'Ninho Tóxico', custo: 2, texto: '+1 de força quando defendem numa região morta.' },
      ],
      cartas: [
        { id: 'u1', valor: 0, nome: 'Radiação', texto: '+1 para cada região morta vizinha a esta.' },
        { id: 'u2', valor: 1, nome: 'Regeneração', texto: 'Se perder, as unidades tiradas voltam para a capital.' },
        { id: 'u3', valor: 1, nome: 'Mutação Súbita', texto: 'Se vencer, 1 Recruta seu na batalha vira Guerreiro.' },
        { id: 'u4', valor: 2, nome: 'Acolhida', texto: 'Se vencer, 1 unidade que o perdedor tira vira um Recruta seu.' },
        { id: 'u5', valor: 3, nome: 'Fúria Radioativa', texto: 'Só em ruína ou região morta; se não, vale 1.' },
      ],
    },
  },
};

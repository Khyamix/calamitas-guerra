# Calamitas: Guerra em Orbis Fractus — mesa de teste (versão 5.5)

Mesa online para testar a versão 5.5 do board game, "a Vida é tudo".

## Como jogar

1. Um jogador clica em **Criar mesa online** e manda o link (**Copiar link da mesa**). Cada um escolhe um lado.
2. Na aba **Minha vez** ficam as 4 ações. Cada uma conta um turno (4 por estação):
   - **Colher:** marque regiões onde você tem unidades (até 3; 4 no outono) e clique em Colher. A mesa tira a Vida das regiões, soma a da capital e põe tudo na sua reserva.
   - **Recrutar:** cada compra cobra o custo e põe a unidade na capital (ela sai marchando). Na primavera há um Recruta grátis. Termine com **Concluir Recrutar**.
   - **Marchar:** cada unidade anda 1 região (para uma vizinha); a mesa recusa passos maiores e bloqueia as outras ações depois que você mexeu. Arraste e clique em **Concluir Marcha**: se alguma unidade entrou em região inimiga, a batalha começa sozinha; depois de cada batalha (e do recuo de quem perdeu, pelo painel embaixo do mapa), clique de novo até o turno terminar. Só quem está na vez move unidades. O botão **Mover livre** desliga a checagem para corrigir erros (recuos de batalha já são 1 região e não precisam dele) (no inverno, custa 1 Vida).
   - **Ação da nação:** clique na região. Enxamear cobra 1 Vida, tira 1 da região e põe 2 Larvas lá. Muda cobra 1 Vida e troca um Guerreiro dali por uma Guarda de Coral em muda (força 0 até o fim da estação).
3. **Batalha:** escolha a região e quem ataca, depois **Iniciar batalha**. Cada um escolhe a carta na aba **Cartas**. A mesa soma unidades, bônus e carta, calcula os efeitos de força das cartas (Enxame, Maré de Quitina, Maré Alta, Muralha, Golpe da Tamarutaca, Barricada, Grito, Sabotagem) e sugere o vencedor. Ao confirmar, ela tira 1 de Vida da região, paga vitória, pilhagem e saque, aplica Devorar, Recife Vivo, Eclosão e as cartas dos Rebeldes, e tira os Rebeldes vencidos (ou faz eles fugirem). A Tamarutaca e a Armadilha de Sucata tiram a unidade de força 1 sozinhas. Fica com vocês: quem perde escolhe a unidade que sai e para onde recua.
4. **Mapa:** sorteado a cada mesa nova, com a pilha de 20 hexágonos de `data.js` e um teste de equilíbrio entre as capitais. Arrastar mais de 4 unidades para uma região mostra um aviso.
5. **Encerrar estação:** recupera a Vida (primavera e outono), zera os turnos e confere se o mundo morreu.
6. No topo aparece **de quem é a vez** (quem fez menos turnos na estação; no empate, abre quem começa a estação, que gira a cada estação). No painel, o **resumo** mostra o que cada ação rende agora.
7. O **placar** no topo é calculado sozinho: reserva + Vida das regiões que você controla (sem a capital).

**Testar sozinho** guarda tudo no navegador e deixa trocar de lado.

## Mudanças da 5.5

- **Mapa maior:** 21 hexágonos (2 jogadores, capitais a 6 passos), 26 (3) e 31 (4); pilha de 40 hexágonos, 8 por terreno.
- **Objetivos de estação:** 4 dos 13 sorteados, um por estação, visíveis no topo junto com o próximo. Valem 2 pontos (3 no inverno), numa trilha à parte da Vida; empate dá 1 a cada empatado.
- **Locais especiais:** 3 (2 jogadores) ou 4 no mapa, igualmente perto das capitais: Nascente, Forte, Passagem, Mercado e Santuário.
- **Capital:** +1 de defesa; saque fixo de 3 Vida (ou a pilhagem, se maior); +2 para retomar a própria capital.
- **Tributo:** teto 4.

## Mudanças da 5.4

- **Marcha volta a 1 região por unidade** (as rápidas andam 2), mas **Marchar pode ser feita 2 vezes no turno**: na segunda, quem acabou de chegar anda de novo. Substitui a marcha "pelas suas terras" da 5.3.
- **Território vazio se defende:** +1 (+2 no inverno), além do apoio e da carta.

## Mudanças da 5.3

- **Duas ações diferentes por turno** (Colher, Recrutar, Marchar, ação da nação, Evoluir), nunca a mesma duas vezes; "Encerrar turno" depois de uma, se quiser.
- **Unidade recrutada não anda no mesmo turno.**
- **Marcha pelas suas terras:** até 2 regiões por regiões que você já dominava; entrar numa que não é sua encerra o movimento. Unidades rápidas andam 1 a mais; o Voo ignora a regra.
- **Ações livres** (1 vez por turno, não gastam ação): Muda, Tecer, Pastorear, Amaldiçoar (sempre 1 Vida), Rio Abaixo, Controle Mental, Desembarque. Ancião Tartus: o dono não colhe região amaldiçoada.
- **Quem perde a batalha tira 1 unidade**, atacando ou defendendo.
- **Efeitos iguais de unidade não somam** numa batalha. **Campeão custa 3.**
- **Pontos:** +1 por região dominada, viva ou morta (sem a capital).

## Mudanças da 5.2

- **Encerrar estação:** quando todos fizeram os turnos, um botão grande cobre o mapa e o painel de ações some, para não clicar em ação por engano.
- **SUA VEZ** pulsando no topo e no painel de ações; contador de **unidades em campo / limite** ao lado da reserva (fica vermelho no limite).
- Botão **← Início** na mesa e **Voltar para a mesa** na tela inicial.
- **Recuperar carta:** quem perde atacando não perde a chance ao concluir a marcha; vale até o fim do seu próximo turno.
- **Amaldiçoar (Répteis):** a região amaldiçoada não paga Tributo ao dono, e a Vida que ela perde vai para a reserva dos Répteis.
- **Muda (Crustáceos):** a Guarda de Coral fica mole só até o fim do próximo turno dos Crustáceos, não a estação toda.
- **Evoluir vale 2 pontos** no fim do jogo.

## Fim de jogo (5.1)

Quando a partida acaba, o painel de ações vira o placar final (vencedora, reserva, Vida das regiões e pontos; empate decidido por quem domina mais regiões) e as ações e o arraste das peças ficam travados. O mapa e o registro continuam para conferir.

## As 11 nações na mesa (5.0)

Até 4 por mesa, marcadas no lobby. Tudo abaixo é automático:

- **Répteis:** Sangue-frio (+1 no verão e no deserto; −1 no inverno, salvo Couraça). Amaldiçoar põe uma caveira numa região de outra nação vizinha à sua; no fim da estação ela perde 1 Vida (2 com Peçonha). Grátis com o Ancião Tartus no mapa. Crocodilo +1 na água. Ovos ao Sol barateia as compras do verão.
- **Anfíbios:** Bioindicador (+1 em região com 3+ de Vida, −1 com 1 ou menos). Chamar a Chuva dá +2 a uma região viva de água ou floresta. O Girino vira Guerreiro no fim da estação se estiver na água. O Assassino anula a unidade mais forte do defensor. Névoa cancela a batalha e devolve o atacante. Imunes à Telepatia.
- **Peixes:** Cardume (+1 por 2 unidades na água; −1 fora, salvo Guelras). Rio Abaixo: até 3 unidades (5 com Rio Cheio) vão de uma água para qualquer outra; o turno vira Marcha. Tubarão vale 1 fora da água; Poraquê +1. Desova escolhe a água onde as compras nascem.
- **Moluscos:** Telepatia (o adversário escolhe primeiro e a carta dele é revelada na hora; os Moluscos esperam). Controle Mental leva uma unidade inimiga de força 1 para outra região vizinha. Polvo nunca é a unidade tirada na derrota. Kraken só entra em água; ao começar uma batalha, o adversário tira 1 unidade.
- **Aves:** Voo de 2 regiões (3 com Térmicas) passando por cima de tudo. Semear dá +1 às regiões com Aves de menos Vida (2, ou 3 com Ninhal). Arara: +1 na região no fim da estação. Condor +1 atacando. Trégua cancela a batalha quando defendem.
- **Humanos:** Máquinas (Colher não tira ficha). No fim da estação, cada região dominada perde 1 (poluição; Filtros guardam a última ficha). Desembarque: até 2 unidades comuns compradas no turno nascem na região escolhida. Droide: teia, cartas e habilidades não o tiram. Mecha não entra em floresta. Artilharia tira 1 unidade de força 1 ao revelar.
- **Mutantes:** Contaminação (terra morta sua rende ao Colher). Mutar: Recruta vira Guerreiro, Guerreiro vira Campeão. Híbrido anda 2. Colosso tira 1 da região no fim da estação. Regeneração devolve à capital as unidades tiradas. Absorção converte 1 unidade tirada em Recruta.
- **Mapa:** cada nação da água ganha +1 hexágono de água e água vizinha à capital (antes: até 2 passos), para o Kraken poder sair.

## Ajustes de mesa (5.0, antes previstos para a 4.21)

- Lembrete no topo do painel de quem perdeu: **Recuperar carta**, com botão direto. A recuperação vence no fim do turno seguinte e some quando a mão volta inteira.
- Visual: borda de domínio na cor da nação, rachaduras nas regiões mortas, tinta da estação no mapa, região pulsando na batalha, rastro da marcha com seta, carta virando ao revelar e placar em barras com a linha da morte do mundo.

## Revisão das nações (4.20)

- Enxame só atacando; Tecelã custa 3; Oportunista +1; Elefante: defendendo e perdendo, ninguém sai.
- Nações da água (`precisaAgua` em `data.js`): +1 hexágono de água no mapa para cada uma e água a até 2 passos da capital (na 5.0: vizinha).

## Limites e Recrutar (4.19)

- Limite por região: 4 unidades de cada nação (6 na própria capital), bloqueado de verdade na marcha, no recrutamento, no Enxamear, na Eclosão e no recuo.
- Ninhada automática: na primavera, Concluir Recrutar dá 1 Recruta grátis.
- Comprar trava o turno em Recrutar (nem colher nem mover depois); mover trava o turno em Marchar. "Mover livre" libera as travas para correções.
- Tecelã: ao concluir a Marcha, toda Tecelã arma teia onde estiver (a seção Marchar mostra onde).

## Mamíferos e 4 jogadores (4.18)

- Mamíferos na mesa: Bando (+1 com 3+ unidades; Lobo conta 2), Pastorear (+1 Vida do banco por região sua com 1 de Vida), Elefante (defendendo e perdendo, sai só ele), cartas e Adaptações automáticas, inclusive o Rugido anulando a carta do adversário.
- Com 3 ou 4 nações o mapa encolhe sozinho (até 70%) para as três colunas caberem na tela.

## Ninhada (4.17)

- O Recruta grátis da primavera vale 1 vez por turno de Recrutar, só na sua vez; depois dele, o turno é de Recrutar.
- Os botões "por efeito" (Larva, Guarda) só aparecem com Mover livre ligado (correção).

## Teia e escolha de perdas (4.16)

- Teia: só em região que você domina ou onde tem unidade (não em vizinhas). Resolvida ao Concluir Marcha. Quem entrou escolhe 1 unidade de força 1 ou 2 que fica presa; se só entraram unidades de força 3+, a teia rasga sem matar.
- Quem perde unidade escolhe qual (painel embaixo do mapa): vale para teia, Tamarutaca e Armadilha de Sucata.

## Flanco e reserva (4.15)

- Flanco: quem ataca ganha +1 se as unidades vieram de 2 regiões, +2 de 3 (entra sozinho na conta).
- Quem anda 2 regiões não atravessa região com inimigo, teia alheia ou território vivo de outra nação.
- A sua reserva de Vida aparece em destaque no topo.

## Nações e teias (4.14)

- No lobby, marque de 2 a 4 nações para a mesa (Insetos, Crustáceos, Aracnídeos, Mamíferos). O mapa usa a forma do número de nações.
- Aracnídeos: Tecer põe teia (marcador no mapa); unidade inimiga que entra numa teia, na marcha, fica presa e sai, e a teia se desfaz. A Tecelã arma teia grátis ao fim da marcha. Emboscada, Oportunista, Lua Cheia, Seda Pegajosa, Fuga pelos Fios, Escorpião e as 3 Adaptações são automáticos.

## Tela, capital e inverno (4.12–4.13)

- Coluna do meio: só as ações do turno. Coluna da direita: resumo, nação, contadores e as cartas (botões Minhas cartas / Adversário; numa batalha em que você precisa escolher, abre nas suas cartas).
- Capital no Colher (`capitalColher` em `data.js`): Crustáceos colhem 2 da capital, Insetos 1. Sem renda passiva.
- Turnos por estação (`turnosPorEstacao`): 4, 4, 4 e 2 no inverno.

## Vez e capital (4.10)

- Só quem está na vez colhe, recruta, marcha, usa a ação da nação ou evolui ("Mover livre" libera para correções).
- Capital ocupada: o dono não recebe Tributo, e as unidades recrutadas nascem numa vizinha da capital que ele domina (escolhida no painel de Recrutar); o saque da invasão acontece uma vez só.
- O recuo se encerra sozinho se não sobrar unidade de quem perdeu na região.

## Adaptações e cartas (4.9)

- **Evoluir:** seção nas Ações. Cada nação tem 3 Adaptações e escolhe só 1 por partida, paga com Vida (gasta o turno). A mesa aplica todas: Asas e Correnteza no alcance da marcha, Feromônio no Enxamear, Sentinelas e Exoesqueleto na força, Maré Viva no fim da estação.
- **Recuperar carta:** o botão só aparece para quem acabou de perder, vale 1 carta e não a jogada na batalha.
- **Larva do Ferrão e da Vespa:** no painel de recuo, a unidade tirada vira Larva de quem venceu.

## Tela (4.8)

Mapa à esquerda, ações no meio (abas Ações, Minhas cartas e Adversário, sem as cartas dele), e à direita o resumo do turno, a sua nação e os contadores de correção.

## Território (4.5)

- **Domínio:** ao arrastar uma unidade para uma região sem dono e sem inimigos, a mesa põe a bandeira da sua nação nela. A bandeira fica mesmo depois que as unidades saem. Clicar na bandeira tira o domínio (só para corrigir erro).
- **Tomar região de outra nação:** arrastar para lá avisa e já deixa a batalha escolhida. Sem unidades lá, quem defende vale o apoio, o terreno e uma carta; não há Vida do banco nem pilhagem. Quem vence a batalha atacando fica com a região.
- **Apoio:** +1 de defesa por região vizinha dominada (a capital conta), até +2. Entra sozinho na conta.
- **Tributo:** no fim da estação, +1 por região dominada, viva, sem inimigos e não colhida, até 3. O painel mostra o previsto.

## Arquivos

- `data.js` — pilha de hexágonos e formas do mapa, estações, unidades, nações e cartas. **Para mudar o jogo, edite só este arquivo.**
- `mapa.js` — sorteio do mapa. `arte.js` — toda a arte (SVG desenhado no código).
- `index.html`, `style.css`, `app.js` — a mesa. `store.js` — Firebase. `firebase-config.js` — mesmo projeto do LCG.
- `firestore.rules` — as regras já foram publicadas; não precisa mexer de novo.

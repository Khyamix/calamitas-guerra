# Calamitas: Guerra em Orbis Fractus — mesa de teste (versão 4.20)

Mesa online para testar a versão 4.20 do board game, "a Vida é tudo".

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

## Revisão das nações (4.20)

- Enxame só atacando; Tecelã custa 3; Oportunista +1; Elefante: defendendo e perdendo, ninguém sai.
- Nações da água (`precisaAgua` em `data.js`): +1 hexágono de água no mapa para cada uma e água a até 2 passos da capital.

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

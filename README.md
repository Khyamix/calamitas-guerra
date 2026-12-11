# Calamitas: Guerra em Orbis Fractus — mesa de teste (versão 4.3)

Mesa online para testar a versão 4.3 do board game, "a Vida é tudo" (Insetos contra Crustáceos).

## Como jogar

1. Um jogador clica em **Criar mesa online** e manda o link (**Copiar link da mesa**). Cada um escolhe um lado.
2. Na aba **Minha vez** ficam as 4 ações. Cada uma conta um turno (4 por estação):
   - **Colher:** marque suas regiões (até 3; 4 no outono) e clique em Colher. A mesa tira a Vida das regiões, soma a da capital e põe tudo na sua reserva.
   - **Recrutar:** cada compra cobra o custo e põe a unidade na capital. Na primavera há um Recruta grátis. Termine com **Concluir Recrutar**.
   - **Marchar:** arraste as unidades e clique em **Registrar Marcha** (no inverno, custa 1 Vida).
   - **Ação da nação:** clique na região. Enxamear cobra 1 Vida, tira 1 da região e põe 2 Larvas lá. Muda cobra 1 Vida e troca um Guerreiro dali por uma Guarda de Coral em muda (força 0 até o fim da estação).
3. **Batalha:** escolha a região e quem ataca, depois **Iniciar batalha**. Cada um escolhe a carta na aba **Cartas**. A mesa soma unidades, bônus e carta, calcula os efeitos de força das cartas (Enxame, Maré de Quitina, Maré Alta, Muralha, Golpe da Tamarutaca, Barricada, Grito, Sabotagem) e sugere o vencedor. Ao confirmar, ela tira 1 de Vida da região, paga vitória, pilhagem e saque, aplica Devorar, Recife Vivo, Eclosão e as cartas dos Rebeldes, e tira os Rebeldes vencidos (ou faz eles fugirem). A Tamarutaca e a Armadilha de Sucata tiram a unidade de força 1 sozinhas. Fica com vocês: quem perde escolhe a unidade que sai e para onde recua.
4. **Mapa:** sorteado a cada mesa nova, com a pilha de 20 hexágonos de `data.js` e um teste de equilíbrio entre as capitais. Arrastar mais de 4 unidades para uma região mostra um aviso.
5. **Encerrar estação:** recupera a Vida (primavera e outono), zera os turnos e confere se o mundo morreu.
6. O **placar** no topo é calculado sozinho: reserva + Vida das regiões que você controla (sem a capital).

**Testar sozinho** guarda tudo no navegador e deixa trocar de lado.

## Arquivos

- `data.js` — pilha de hexágonos e formas do mapa, estações, unidades, nações e cartas. **Para mudar o jogo, edite só este arquivo.**
- `mapa.js` — sorteio do mapa. `arte.js` — toda a arte (SVG desenhado no código).
- `index.html`, `style.css`, `app.js` — a mesa. `store.js` — Firebase. `firebase-config.js` — mesmo projeto do LCG.
- `firestore.rules` — as regras já foram publicadas; não precisa mexer de novo.

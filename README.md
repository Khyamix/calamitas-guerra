# Calamitas: Guerra em Orbis Fractus — mesa de teste (versão 4.2)

Mesa online para testar a versão 4.2 do board game, "a Vida é tudo" (Insetos contra Crustáceos).

## Como jogar

1. Um jogador clica em **Criar mesa online** e manda o link (**Copiar link da mesa**). Cada um escolhe um lado.
2. Na aba **Minha vez** ficam as 4 ações. Cada uma conta um turno (4 por estação):
   - **Colher:** marque suas regiões (até 3; 4 no outono) e clique em Colher. A mesa tira a Vida das regiões, soma a da capital e põe tudo na sua reserva.
   - **Recrutar:** cada compra cobra o custo e põe a unidade na capital. Na primavera há um Recruta grátis. Termine com **Concluir Recrutar**.
   - **Marchar:** arraste as unidades e clique em **Registrar Marcha** (no inverno, custa 1 Vida).
   - **Ação da nação:** cobra o custo e põe as peças novas na capital, para você arrastar.
3. **Batalha:** escolha a região e quem ataca, depois **Iniciar batalha**. Cada um escolhe a carta na aba **Cartas**. A mesa mostra a força das unidades, os bônus de terreno, estação e nação e o valor da carta. Os efeitos das cartas vocês aplicam à mão. Ao clicar em quem venceu, a mesa tira 1 de Vida da região e faz a pilhagem.
4. **Encerrar estação:** recupera a Vida (primavera e outono), zera os turnos e confere se o mundo morreu.
5. O **placar** no topo é calculado sozinho: reserva + Vida das regiões que você controla (sem a capital).

**Testar sozinho** guarda tudo no navegador e deixa trocar de lado.

## Arquivos

- `data.js` — mapa, estações, unidades, nações e cartas. **Para mudar o jogo, edite só este arquivo.**
- `index.html`, `style.css`, `app.js` — a mesa. `store.js` — Firebase. `firebase-config.js` — mesmo projeto do LCG.
- `firestore.rules` — as regras já foram publicadas; não precisa mexer de novo.

# Calamitas: Guerra em Orbis Fractus — mesa de teste

Mesa livre e online para testar o protótipo v3 do board game (Insetos contra Crustáceos).
As regras ficam com os jogadores: a mesa guarda as peças no mapa, a Vida de cada região,
as estações, os tabuleiros pessoais, as ordens ocultas e as cartas de combate na mão.

## Como jogar

1. Um jogador clica em **Criar mesa online** e manda o link (botão **Copiar link da mesa**) ou o código de 4 letras.
2. Cada um escolhe um lado: Insetos ou Crustáceos.
3. **Peças:** arraste no mapa. Para tirar uma peça, solte na área **Reserva**. Peças novas na aba **Peças**.
4. **Vida:** clique nas bolinhas da região (clicar na última bolinha cheia tira 1).
5. **Ordens:** aba **Ordens** → **Colocar** → arraste até a região. Só o dono vê o tipo. **Revelar todas as ordens** mostra todas juntas.
6. **Batalha:** escolha a região e clique em **Iniciar batalha**. Cada um escolhe a carta na aba **Cartas**; quando os dois escolhem, as cartas aparecem juntas. **Encerrar batalha** tira 1 de Vida da região.
7. **Estação:** o botão **Encerrar …** aplica a recuperação de Vida, a Vida máxima da próxima estação e recolhe as ordens.

**Testar sozinho** guarda tudo no próprio navegador e deixa trocar de lado (hotseat).

## Arquivos

- `index.html`, `style.css`, `app.js` — a mesa.
- `data.js` — mapa, nações, cartas, ordens e seções. **Para mudar o jogo, edite só este arquivo.**
- `store.js` — ligação com o Firebase (ou com o navegador, no modo de teste).
- `firebase-config.js` — o mesmo projeto Firebase do site do LCG.
- `firestore.rules` — regras de segurança (LCG + board game) para colar no console do Firebase.

## Limites

- A mão e o tipo das ordens ficam num documento que só o dono lê. Se você trocar de navegador, use **Assumir este lado**, mas as ordens já colocadas e a carta escolhida ficam no navegador antigo.
- **Recomeçar a partida** zera a mesa para os dois; o outro jogador deve recarregar a página.

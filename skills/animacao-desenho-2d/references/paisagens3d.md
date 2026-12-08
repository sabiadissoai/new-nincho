# Paisagens 3D completas (`paisagem_*`)

Cada asset monta o mundo inteiro em volta da ação (chão de 1,4 km com manchas e relevo, vegetação e construções instanciadas, horizonte) num objeto só, leve para renderizar. Os bonecos continuam 2D; **o cenário é sempre 3D de verdade**. Use um por cena, em `pos: [0,0,0]`, e coloque por cima os assets do catálogo que agem perto da câmera.

No gerador: `paisagem(tipo, params)` (de `ajudantes.mjs`) cria o objeto com `livre: 'auto'`; no fim, `liberarPaisagens(cenas)` troca o `'auto'` por círculos livres calculados do caminho câmera→alvo de cada `pos/olha` e da área de cada objeto (`RAIO_ASSET`). Dá para passar `livre: [[x, z, raio], ...]` à mão.

| Tipo | Quando usar | Params principais |
|---|---|---|
| `paisagem_cerrado` | campo, sertão, interior, "meio do nada", estrada de terra | `estrada` (pontos [x,z] ou `[]`), `cerca`, `clareira` (terra vermelha na área livre), `densidade` (0,55 = ralo), `aves`, `seed` |
| `paisagem_obra` | cidade sendo construída, canteiro, mutirão | `progresso` 0..1 (esqueleto → andaime → fachada), `congresso` [x,z] ou `null` (silhueta ao fundo), `aves` |
| `paisagem_esplanada` | capital pronta, festa cívica, governo | `congresso` [x,z] (centro da plataforma; torres 16×escala m atrás), `escalaCongresso`, `ministerios`, `aves` |
| `paisagem_rio_antigo` | século XIX, império, cidade colonial à beira-mar | `fundo` (z da fileira de sobrados; −14 a −20 mostra telhados e morros) |

O que cada uma tem:
- **Cerrado**: capim seco/verde e terra vermelha em manchas, árvores tortas (5 formatos), ipês amarelos e roxos, moitas, ~3 mil tufos de capim, cupinzeiros, pedras, vereda de buritis, estrada de terra com trilhas de pneu e cerca de arame, urubus planando, anel de chapadas vermelhas de topo verde (150–215 m, com névoa de distância) e serras azuladas (~500 m).
- **Obra**: chão de terra vermelha com marcas de pneu, grade de blocos de superquadra em vários estágios, guindastes com lança girando, barracões de tábua, montes de terra, pilhas de madeira, postes, caixas d'água, Congresso em obra no horizonte e cerrado + chapadas em volta.
- **Esplanada**: gramado, avenidas largas, 22 ministérios de vidro verde, mastros com bandeiras balançando, árvores, Congresso (torres + cúpula + "prato"), lago azul atrás, outra margem com cerrado e chapadas.
- **Rio antigo**: rua de pedra, fileira de sobrados coloridos (janelas verdes, sacadas), segunda fileira atrás, igreja de duas torres, palmeiras-imperiais, lampiões, mar e morros de granito com mata.

Dicas:
- `ambiente.fundo` continua obrigatório (use `campo`); a paisagem cobre quase todo o fundo padrão. `chao: 'grama'` só na Esplanada (o motor põe florzinhas perto).
- Mesma paisagem com os mesmos params em cenas seguidas = mesmo mundo (continuidade). O `livre` muda por cena, então ela é remontada (~0,2 s, sem problema).
- Para "o nada" do cerrado, mire a câmera ao longo da estrada: ela some no horizonte entre as chapadas.
- Para mostrar o Congresso inteiro, câmera a 70–90 m das torres ou mirando para cima (`olha` y 6–10).
- Tema novo sem paisagem própria: componha com a mais próxima (cerrado serve para sertão e interior; obra serve para qualquer construção) e diga a limitação ao usuário. Para criar outra, siga o padrão do arquivo `paisagens3d.js` (tudo instanciado, `semSombra` no que fica longe).

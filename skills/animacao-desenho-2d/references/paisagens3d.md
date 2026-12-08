# Paisagens 3D completas (`paisagem_*`)

Cada asset monta o mundo inteiro em volta da ação (chão de 1,4 km com manchas e relevo, vegetação e construções instanciadas, horizonte) num objeto só, leve para renderizar. Os bonecos continuam 2D; **o cenário é sempre 3D de verdade**. Use um por cena, em `pos: [0,0,0]`, e coloque por cima os assets do catálogo que agem perto da câmera.

No gerador: `paisagem(tipo, params)` (de `ajudantes.mjs`) cria o objeto com `livre: 'auto'`; no fim, `liberarPaisagens(cenas)` troca o `'auto'` por círculos livres calculados do caminho câmera→alvo de cada `pos/olha` e da área de cada objeto (`RAIO_ASSET`). Dá para passar `livre: [[x, z, raio], ...]` à mão.

| Tipo | Quando usar | Params principais |
|---|---|---|
| `paisagem_cerrado` | campo, sertão, interior, "meio do nada", estrada de terra | `estrada` (pontos [x,z] ou `[]`), `cerca`, `clareira` (terra vermelha na área livre), `densidade` (0,55 = ralo), `aves`, `seed` |
| `paisagem_obra` | cidade sendo construída, canteiro, mutirão | `progresso` 0..1 (esqueleto → andaime → fachada), `congresso` [x,z] ou `null` (silhueta ao fundo), `aves` |
| `paisagem_esplanada` | capital pronta, festa cívica, governo | `congresso` [x,z] (centro da plataforma; torres 16×escala m atrás), `escalaCongresso`, `ministerios`, `aves` |
| `paisagem_rio_antigo` | século XIX, império, cidade colonial à beira-mar (rua) | `fundo` (z da fileira de sobrados; −14 a −20 mostra telhados e morros) |
| `paisagem_porto_colonial` | praia/porto colonial com naus (Salvador 1549, cais do Rio 1808, descobrimento, pirataria) | `cidade` 0 (fundação: mata, cabanas, paliçada) ou 1 (cidade pronta), `estilo` `'salvador'` (escarpa com cidade alta) ou `'rio'` (cais plano com sobrados e morros de granito), `praia` (z da água, mar para −Z), `escarpa` (z do fundo), `naus` [[x,z,giro,escala]] |
| `paisagem_cidade_interior` | cidade pequena do interior, comício, festa de praça, anos 1930–1960 | `raioPraca` (metade do lado da praça; casario começa ~5 m depois) |

O que cada uma tem:
- **Cerrado**: capim seco/verde e terra vermelha em manchas, árvores tortas (5 formatos), ipês amarelos e roxos, moitas, ~3 mil tufos de capim, cupinzeiros, pedras, vereda de buritis, estrada de terra com trilhas de pneu e cerca de arame, urubus planando, anel de chapadas vermelhas de topo verde (150–215 m, com névoa de distância) e serras azuladas (~500 m).
- **Obra**: chão de terra vermelha com marcas de pneu, grade de blocos de superquadra em vários estágios, guindastes com lança girando, barracões de tábua, montes de terra, pilhas de madeira, postes, caixas d'água, Congresso em obra no horizonte e cerrado + chapadas em volta.
- **Esplanada**: gramado, avenidas largas, 22 ministérios de vidro verde, mastros com bandeiras balançando, árvores, Congresso (torres + cúpula + "prato"), lago azul atrás, outra margem com cerrado e chapadas.
- **Porto colonial**: areia, mar com espuma na beira, naus balançando, coqueiros, outra margem da baía com morros e mata (tapa o horizonte). Salvador: escarpa verde de 30 m com muralha, sobrados e duas igrejas no topo, armazéns, caixas de açúcar e trapiche embaixo. Rio: fileira de sobrados de frente para o mar, igreja de duas torres, morros de granito.
- **Cidade do interior**: praça de terra com fícus redondos, casario térreo colorido nos três lados, igreja matriz de uma torre ao fundo (−Z), postes de madeira com fios, cerrado e chapadas baixas em volta.
- **Rio antigo**: rua de pedra, fileira de sobrados coloridos (janelas verdes, sacadas), segunda fileira atrás, igreja de duas torres, palmeiras-imperiais, lampiões, mar e morros de granito com mata.

Dicas:
- `ambiente.fundo` continua obrigatório (use `campo`); a paisagem cobre quase todo o fundo padrão. `chao: 'grama'` só na Esplanada (o motor põe florzinhas perto).
- Mesma paisagem com os mesmos params em cenas seguidas = mesmo mundo (continuidade). O `livre` muda por cena, então ela é remontada (~0,2 s, sem problema).
- Para "o nada" do cerrado, mire a câmera ao longo da estrada: ela some no horizonte entre as chapadas.
- Para mostrar o Congresso inteiro, câmera a 70–90 m das torres ou mirando para cima (`olha` y 6–10).
- Tema novo sem paisagem própria: componha com a mais próxima (cerrado serve para sertão e interior; obra serve para qualquer construção) e diga a limitação ao usuário. Para criar outra, siga o padrão do arquivo `paisagens3d.js` (tudo instanciado, `semSombra` no que fica longe).

Objetos de época (fora das paisagens, para pôr perto da câmera):
- `nau`: nau portuguesa com velas da cruz de Cristo, balança sozinha; proa para +Z, então ela vira para onde anda com `movimentos` (frota chegando). Para tiro de canhão, fluxos `fumaca` + `fagulha` com `origem: { ancora: '<id da nau>', desloca: [0, 1.2, 2.6] }`.
- `acampamento_expedicao`: 3 barracas de lona, carro de boi, tripé com teodolito (em [1.5,0,1.2] local), caixotes, fogueira e mastro com bandeira.
- `obelisco`: marco de pedra com placa (`altura`). Combine com `aparece: t` para "inauguração".
- Item de boneco `estandarte`: bandeira branca com a cruz vermelha (Portugal antigo). O item `bandeira` é a do Brasil; não use antes de 1889.


## Assets detalhados (`detalhados.js`)

| asset | o que é | params principais |
|---|---|---|
| `carro_detalhado` | carro de lataria curva, vidro com interior, faróis, aros de 5 raios, placa Mercosul | `tipo` sedan/hatch/suv, `cor`, `interior`, `aro`, `taxi`, `policia`; variantes vermelho, azul, branco, preto, amarelo_hatch, verde_hatch, suv_prata, suv_laranja, taxi, policia |
| `casa_interior` | casa 11×7 m com quarto, sala e cozinha mobiliados | `corte` frente/teto/nenhum, cores de parede, destaque, telhado, sofá, edredom, cozinha; variantes fechada, vista_de_cima, rosa, azul |
| móveis | sofa, tv_rack, mesa_centro, tapete, estante_livros, luminaria, planta_vaso, quadro, cama_casal, criado_mudo, guarda_roupa, balcao_cozinha, fogao, geladeira, mesa_jantar | cores por asset (veja `catalog/RESUMO.md`) |

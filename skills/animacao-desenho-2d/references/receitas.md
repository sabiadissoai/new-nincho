# Receitas, enquadramento e armadilhas

## Enquadramento em 9:16 (lente padrão do motor)
A largura visível é só ~0,39 × a distância. Com bonecos de 1,55 m:
| Plano | Distância da câmera | Altura da câmera | Mira (`olha`) |
|---|---|---|---|
| close de rosto | 1,3–1,8 m | 1,1–1,3 | y 1,25 no rosto |
| médio de 1 boneco | 2,5–3,5 m | 0,9–1,1 | y 1,0 |
| 2–3 bonecos lado a lado (0,9–1 m entre eles) | 5–6 m | 0,9–1,0 | y 1,0 no centro do grupo |
| multidão de 7 por fila | 8–13 m | 1,5–2 | y 2 |
| boneco no mapa (altura 0,8) | 3–8 m, de cima | 3–8 | o boneco |
Regra de bolso: um objeto sai da tela se o ângulo entre ele e a direção da câmera passar de **~11° na horizontal**. Para conferir rápido: `atan(|lateral| / frente)`.

## Técnicas prontas (`ajudantes.mjs`)
| Técnica | Como |
|---|---|
| Transição "passou na frente" | `varre('w1', camDaCena, inicioDaCena, 0.4, { variante: 'operario' })` dentro de `objetos` |
| Poeirinha de corrida | `poeiraDe('id', de, ate)` em `fluxos` (vapor pequeno, segue o boneco) |
| Soco de zoom numa palavra | `soco(de, ate, 1.12)` em `efeitos`; termine junto com a cena (a volta do zoom é seca) |
| Brilho em cruz | `emotes: [[t, t+0.8, 'brilho']]` no boneco (fica sobre o chapéu/cabeça) |
| Contador na tela | `distribuir(cenas, 'textos', [{ texto: 'FALTAM 100 DIAS', de, ate, estilo: 'destaque' }])` + ícone `relogio` |
| Preto e branco da virada | `distribuir(cenas, 'efeitos', [{ tipo: 'pretoebranco', de, ate, zoom: 1.1 }])` |
| Corrida acompanhada (abertura do original) | bonecos com `corre` + `movimentos` de 13 m; câmera `travelling` paralela (mesmo z, x andando junto) a ~5 m |
| Mapa "cerco" | `mapa2d` com `raios` e `pegadas`, boneco no centro, câmera alta subindo de `[0,3,3]` para `[0,9,6]` |
| Mesa de políticos | `forma` caixa marrom 3,2×0,8×1 na frente; 3 bonecos atrás (a mesa esconde as pernas) |
| Multidão comemorando | 7 por fila, x a cada ~1 m, filas a cada 1,1 m; `gestos` `pula`/`bracos_cima` com início escalonado; `seed` diferente |
| Gente dormindo/cansada | `expressao: 'triste'` + emote `zzz` |
| Obra/trabalho | `item: 'pa'` + `cava`, `item: 'martelo'` + `martela` + `fagulha` pequena |

## Armadilhas já encontradas
| Sintoma | Causa | Conserto |
|---|---|---|
| "Pedras" bege na frente dos pés | `poeira` com tamanho normal perto da câmera | `poeiraDe` (vapor, tamanho 0,11) ou poeira a > 8 m da câmera |
| Bolhas laranja/amarelas enormes | `fagulha`/`luz` com taxa e tamanho altos perto da câmera | `fagulha` tamanho ≤ 0,035 e taxa ≤ 10 em closes |
| Câmera mostra só chão/céu | mira longe do grupo ou grupo fora dos ±11° | recalcule com a tabela acima |
| Multidão tampando o protagonista | povo entre a câmera e ele | ponha o povo **atrás** (z menor) — o boneco 2D sempre olha para a câmera mesmo assim |
| Poste na frente do cartaz | versões antigas do `cartaz2d` | o asset atual já descola o papel do poste |
| Torres/prédios brancos estourados | câmera perto de `forma` branca grande | afaste ou use cores menos brancas (#e3e7eb) |
| Texto/efeito some no corte | cada cena tem os seus | `distribuir()` |
| Validador "pouca animação" em cena de boneco | pack sem o ajuste do instalador | rode `scripts/instalar.py` |
| Retângulo/"aura" clara em volta do boneco | o passe de sombra ambiente (GTAO) do motor via o plano inteiro do desenho | já corrigido no `bonecos2d.js` atual; reinstale a skill se aparecer |
| Boneco "transparente" (linhas do prédio/parede atrás aparecem no rosto e no corpo) | o boneco ficava fora do passe de sombra ambiente e a sombra do fundo era pintada por cima dele | corrigido: nesse passe o boneco desenha só a **silhueta recortada** (grade de retângulos tirada do próprio desenho). Não volte a esconder o boneco desse passe |
| Boneco atravessando caminhão, mesa, tijolos, prédio | posição ou caminho (`movimentos`) passando por dentro de um objeto | rode `node <skill>/scripts/checar_colisoes.mjs projects/<nome>` e afaste até zerar |
| Cenário "plano", chão liso, sem horizonte | só `ambiente.fundo` + uns assets soltos | ponha um `paisagem_*` em toda cena (veja `paisagens3d.md`) |
| Colina verde com pinheiros no horizonte do cerrado | fundo `campo` do motor aparecendo numa brecha | o anel de chapadas já cobre quase tudo; se aparecer, gire a câmera alguns graus ou mude `seed` |
| Árvore/moita gigante na frente da lente | paisagem sem área livre no caminho da câmera | `liberarPaisagens(cenas)` no fim do gerador (ou `livre` manual com a câmera) |
| Prédio da paisagem atravessando um asset do catálogo | asset grande sem raio livre | acrescente o id em `RAIO_ASSET` do `ajudantes.mjs` |

## Checklist dos quadros (`--quadros`)
- [ ] Quem a frase cita está na tela, inteiro (cabeça e pés) ou em close proposital.
- [ ] Nenhum boneco cortado pela metade na borda sem querer.
- [ ] Rosto de quem fala livre da legenda (faixa 62–72%).
- [ ] Emotes visíveis (não saindo pelo topo).
- [ ] Nada gigante na frente da lente (partículas, postes).
- [ ] Cena vizinha com plano/ângulo diferente.
- [ ] Há horizonte com sentido (chapada, morro, cidade, lago) e chão com manchas, não um plano liso.
- [ ] Nenhuma árvore, moita ou poste da paisagem tapando a lente.
- [ ] Nenhum boneco atravessando objeto (o `checar_colisoes.mjs` zerou) nem parecendo transparente.
- [ ] Última cena termina no enquadramento da primeira.

## Armadilhas novas (vídeo das capitais)
- **Áudio adiantado**: se a primeira fala não começa no segundo 0, o `amix` antigo jogava tudo para o começo. O `montar_audio.py` agora tem uma base de silêncio do tamanho do vídeo; confira com `ffprobe` que `narracao.wav` tem a duração de `falas.json`.
- **Bolas brancas/marrons perto da câmera**: fluxos `vapor`/`poeira` com tamanho > 0,1 a menos de 5 m da câmera viram "pedras". Use poeira só longe (vento) ou bem pequena.
- **Faíscas no rosto**: `fagulha` perto da cabeça de quem fala tapa o rosto; ponha a origem acima e atrás (y +1,5, z −1,5) ou use só o emote `brilho`.
- **Vista de cima no 9:16**: o quadro é estreito (±11° na horizontal). Para mostrar um mapa de 12 m inteiro, a câmera precisa de ~25–30 m de altura; desloque um pouco a câmera no eixo que deve ficar "para cima" na tela.
- **Fala de personagem que não cabe no espaço**: acelere só aquele clipe (`velocidade` 1,1–1,2 no `falas.json`) em vez de empurrar o resto do vídeo.

## Visual do canal: tudo redondo e detalhado (regra fixa)

- **Nada em pixels/facetas.** O `instalar.py` troca motor e helpers pelas versões lisas (`assets/pack/`): esferas, morros, nuvens, árvores, partículas e `forma` com muitos segmentos e `flatShading: false`. Os originais vão para `_arquivo/antes-skill/`.
- Em asset novo: `SphereGeometry` ≥ 32×20, cilindros ≥ 28 lados, `rbox` com raio, `flatShading: false`. Para lataria/perfil curvo use `ExtrudeGeometry` com bisel + `mergeVertices` + `computeVertexNormals` (veja `extrudaLado` em `detalhados.js`).
- **Carros:** `carro_detalhado` (tipo sedan|hatch|suv, variantes taxi/policia/cores). `carro_sedan`/`carro_hatch` já usam esse modelo. Vidro escuro transparente mostra bancos e volante; faróis acesos; rodas giram ao mover.
- **Casa por dentro:** `casa_interior` com `corte: "frente"` (casa de boneca): quarto x<-2, sala -2..2,6, cozinha x>2,6; piso em y=0,22; câmera boa: `pos [0, 8, 14.5]`, `olha [0, 0.9, -0.6]` (1:1) ou mais alta/afastada em 9:16. `corte: "nenhum"` = casa fechada com telhado (dá para ver os móveis pelas janelas).
- **Cômodo avulso** (fundo `interior`): `sofa`, `tv_rack`, `mesa_centro`, `tapete`, `estante_livros`, `luminaria`, `planta_vaso`, `quadro` (topo em y; ponha `pos[1]` ≈ 2,3), `cama_casal`, `criado_mudo`, `guarda_roupa`, `balcao_cozinha` (com azulejo e armários), `fogao`, `geladeira`, `mesa_jantar`.
- Boneco 2D sentado no sofá: assento em y ≈ 0,47; na cadeira ≈ 0,5.

## Legenda dinâmica + PNGs em sequência (padrão Fatos Global)

- Storyboard: `"legendas": { "ativo": true, "estilo": "dinamico", "palavrasPorBloco": 3, "corDestaque": "#ffd60a", "enfase": [palavras-chave], "posicaoY": 0.66 }` — nada de balão; as palavras estouram uma a uma.
- Listas faladas ("cinza, água e gordura… vira sabão"): elemento `sequencia` em `pos [0.5, 0.27]`, `tamanho ~0.19`, itens `{ img, palavra?, sinal?, destaque? }`. Cada ícone aparece na hora em que a palavra é falada. Para listas que atravessam cortes, use `distribuir(cenas, 'elementos', [...])` (ajudantes.mjs): a animação continua sem repetir o "pop".
- Ícone isolado num momento: `{ tipo: 'imagem', img: 'cranio', pos: [0.5, 0.28], tamanho: 0.2, de, ate }`.
- Biblioteca de ícones cartoon (PNG 512 px, contorno preto) em `assets/icones/`; desenhos em `tools/icones/desenhos.mjs`, gerar com `node tools/icones/gerar.mjs` (Playwright).
- Fonte da legenda: Inter Display Black (OFL) em `engine/fontes/`.

## Pré-história / era do gelo (eragelo.js)

- `paisagem_era_gelo` params: `paredao` (z do paredão, -10), `caverna` (x da boca), `fogueira` ([2.6,-3] ou null), `cabanas`, `rio` (x=24; a margem esquerda fica em x≈20 — não ponha ninguém entre 20 e 29), `mamutes` ao longe, `neve`.
- `caverna_interior`: cúpula aberta para +Z, pinturas no fundo; câmera em z≈4–7 olhando para -Z.
- `fogueira_viva`, `mamute` (anda [[de,ate]], vira para onde se move), `cabana_pele`, `forno_barro` (cano de ar em -X: fluxo `ar` com `caminho: [[-2.2,0.55,0.1],[-0.8,0.32,0.05]]`), `roda_pedra` e `brinquedo_rodas` (rolam sozinhos com `movimentos`; `giro: 90` para andar em +X).
- Bonecos 2D: com câmera a menos de ~5,5 m do alvo eles saem cortados no vertical; o gerador do projeto das cavernas afasta automaticamente (função `afasta`), exceto cenas marcadas `perto: true` (close proposital).
- Fluxo `eletricidade` precisa de `caminho` (não use origem/destino).
- `rioCongelado: true` deixa o rio de gelo (azul-claro brilhante com rachaduras). Mamutes atrás do paredão (z < -10) ficam escondidos: ponha-os na frente (z ≈ -5 a -7).
- Lua/sol no céu: `forma` esfera `emissivo` alta e na frente do paredão (ex.: lua em [-2,12,-9], tamanho 2,6) e câmera olhando para cima; atrás do paredão some.
- Lente de gelo: esfera achatada `#d6f2ff` com `opacidade: 0.8` e `brilho`; raios de sol = fluxos `luz` com `caminho` [céu → lente → foco], `tamanho` ≈ 0,035 (maior que isso vira bolha amarela gigante perto da câmera).
- Pedra-mesa: esfera [1,0.8,0.8] em y -0,35 (topo em y≈0,45); objetos em cima em y≈0,45–0,5.

## Conferir enquadramento antes do `--quadros`
`node <skill>/scripts/enquadra.mjs projects/<nome>/storyboard.json` lista cada boneco que sai da tela (ângulo lateral > 11,5°) em cada cena, considerando o início e o fim do travelling e os pontos de `movimentos`. Corrija os protagonistas (público ao fundo pode cortar). Na prática: com câmera a ~6 m, os bonecos principais ficam entre x −1,1 e +1,1 do ponto de mira.

## Protagonista ativo (pedido do criador)
Quando a tribo encara, ri, desafia ou recua, o protagonista **reage na tela**: dá um passo à frente, cara brava + `maos_cintura`, acena calmo para acalmar, toma o objeto de volta, tem a ideia (`lampada`). Nunca deixe ele só sofrendo enquanto os outros agem.

## Boneco "velho" (cabelo grisalho)
Corrigido em `bonecos2d.js`: o traço das duas mechas grisalhas ligava uma à outra e atravessava os olhos, parecendo óculos mesmo com `oculos: false`. Se um pack antigo mostrar isso, atualize o `bonecos2d.js`.


## Vídeo de origem de palavra (ex.: "De onde vem o cadê")
- **Palco das palavras**: praça da cidade (`cidade_interior`) + bancada de madeira (tampo em y≈1,0) com as peças `letras2d` em cima. O mascote fica **atrás da bancada** (z ≈ −0,6), com o rosto acima das peças — assim cabe tudo na largura do 9:16. Câmera em `[cx, 1.65, 6.6] → [cx, 1.6, 6.1]` olhando `[cx, 1.45, 0]`.
- Truques que funcionaram: palavra intrusa entra, bate e cai da bancada (rejeitada, com ícone `x` e tremor); prensa descendo de fora do quadro e esmagando 3 palavras numa só; letra do meio caindo no chão (`para → pra`); frase flutuando acima e cada palavra voando para dentro da palavra curta ("engoliu"); corrida na estrada com velocímetro (`imagem`), linhas de vento (`ar`) e as palavras se juntando.
- Mapa detalhado real: veja "Mapa detalhado" em `boneco2d.md`. Alarmes `CADÊ?!` (letras vermelhas flutuando e oscilando) espalhados sobre as regiões mostram "o Brasil inteiro fala assim".
- Ícones de objeto (controle, chave, carregador, livro, velocímetro, lupa, computador) entram pelo elemento `imagem`/`sequencia`, não pelo `icone` (que só tem os símbolos).
- **Voz**: narrador sempre o mesmo (`config/canal.json` → `vozes.narrador`); cada personagem que fala na história (mãe, português, vó) usa outra voz de `vozes.personagens`.

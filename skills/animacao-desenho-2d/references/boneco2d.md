# Referência dos assets 2D

Todos entram em `objetos` do storyboard (são assets de cenário). Com `ajudantes.mjs`: `B2D(id, variante, pos, params, extra)`.

## boneco2d
```js
B2D('ze', 'soldado', [0, 0, 0], {
  fala: [[1.2, 3.4]],                       // boca mexendo (só durante a voz dele)
  anda: [[0, 2]], corre: [[2, 4]],          // ciclo de pernas (combine com "movimentos" para sair do lugar)
  expressao: 'neutro',                      // expressão base
  expressoes: [[2.1, 'surpreso'], [3, 'furioso']],  // troca em instantes exatos
  gestos: [[1, 3, 'aponta']],               // braços
  emotes: [[2.2, 3.5, 'suor']],             // desenho acima/ao lado da cabeça, com "pop"
  item: 'espingarda', lado: 'auto',
}, { movimentos: [{ de: 2, ate: 4, para: [3, 0] }] })
```

| Param | Valores |
|---|---|
| `altura` | m até o topo da cabeça (padrão 1,55; criança 1,05; boneco num mapa 0,8) |
| `pele`, `roupa`, `calca`, `cor2`, `sapato` | cores (`cor2` = cor do detalhe) |
| `detalhe` | `nenhum`, `botoes`, `gravata`, `cinto`, `cartucheira`, `lenco`, `avental`, `colete` |
| `chapeu` + `corChapeu` | `nenhum`, `quepe`, `couro` (meia-lua com estrelas), `cartola`, `coco`, `palha`, `capacete`, `boina`, `coroa` |
| `cabelo` + `corCabelo` | `nenhum`, `curto`, `longo`, `cacheado`, `coque`, `grisalho` |
| `bigode`, `barba`, `oculos`, `bochecha` | true/false |
| `expressao` | `neutro`, `feliz`, `rindo`, `convencido` (olhos fechados, sorriso de lado), `bravo`, `furioso` (rosto vermelho, gritando), `medo`, `surpreso`, `triste`, `gritando`, `desconfiado`, `olhos_estrela` |
| `gestos` | `aponta` (braço direito da tela), `bracos_cima` (comemora), `acena`, `segura`, `maos_cintura`, `treme`, `pula`, `cava`, `martela`, `pensa`, `cai` |
| `emotes` | `brilho` (cruz dourada no topo da cabeça/chapéu), `suor`, `lagrima`, `interrogacao`, `exclamacao`, `estrelas`, `raiva`, `coracao`, `zzz`, `lampada` |
| `item` | `nenhum`, `espingarda`, `papel`, `maleta`, `tocha`, `bandeira`, `microfone`, `pa`, `martelo` |
| `lado` | `auto` (vira para onde anda, vendo pela câmera), `1` (olha para a direita da tela), `-1` (esquerda) |
| `seed` | muda o piscar/balanço (dê um diferente para cada boneco de uma multidão) |

Variantes prontas: `soldado`, `cangaceiro`, `politico`, `camponesa`, `velho`, `crianca`, `rei`, `operario`. Os params que você passar sobrescrevem a variante. **Crie personagens próprios** trocando cores, chapéu e detalhe; não reproduza personagem de outro canal.

Comportamento automático: sempre de frente para a câmera; respira e pisca; se `anda` estiver vazio e ele se mover, anda sozinho; escurece/esquenta com a luz da cena (`dia`, `tarde`, `nublado`, `chuva`); sombra recortada no chão + sombra de contato.

## mapa2d
```js
{ id: 'mapa', asset: 'mapa2d', pos: [0, 0, 0], params: {
  largura: 12, profundidade: 12,
  regioes: [{ nome: 'Goiás', pontos: [[-1.5,-5],[2.2,-5],[2.6,1],[-1.5,1]], cor: '#7fbf6a', rotulo: [0.4,-2] }],
  rota: [[-2,-3],[0,0.5]],                  // tracejado vermelho
  raios: { centro: [0, 0], n: 10 },         // linhas saindo de um ponto (cena do "cerco")
  pegadas: [[[0,0],[3,2],[5,-1]]],          // trilhas de pegadas
  manchas: [{ pos: [0.4,-1.6], raio: 0.6, cor: '#e8483b' }],
} }
```
Coordenadas em metros a partir do centro do papel. Ponha bonecos com `altura: 0.8` em cima (y = 0,02) e câmera alta/inclinada.

### Mapa detalhado (contornos reais)
Para "mostrar o mapa detalhadamente", use contornos de verdade do **Natural Earth** (domínio público; peça permissão antes de baixar `ne_50m_admin_0_countries` e `ne_50m_admin_1_states_provinces` em GeoJSON). O script `scripts/gerar_mapas.py` simplifica os contornos e grava `mapas.json` com dois mapas prontos (Atlântico Brasil–Portugal e Brasil com os 27 estados coloridos por região) e a função de conversão lon/lat → x,z (`geo.atl` / `geo.bra`: `box` + `escala`). Copie e mude a caixa (`box`) para outro lugar do mundo.

Parâmetros extras do `mapa2d` (todos opcionais):

| Parâmetro | O que faz |
|---|---|
| `resolucao` | 1024 (padrão) ou 2048 para mapa grande visto de perto |
| `mar` | cor do mar (com ondinhas); as regiões viram terra por cima |
| `grade` | `true` = meridianos/paralelos tracejados |
| `textos` | `[{ pos:[x,z], texto, tam, cor, italico }]` — nomes de oceano, continente, região |
| `pinos` | `[{ pos:[x,z], cor, nome }]` — alfinetes |
| `rosa` | `{ pos:[x,z], tam }` — rosa dos ventos |

Em cada região: `pontos` pode ser uma lista de anéis (país com ilhas), `opacidade`, `tracejado: false` (linha cheia), `linha` (espessura), `corLinha`, `rotulo: false` (sem nome), `tamRotulo`, `terra: false` (só contorno, sem papel por baixo — use no contorno grosso do país por cima dos estados).

```js
const geo = (lon, lat) => { const [l0,l1,a0,a1] = MAPAS.geo.bra.box; const s = MAPAS.geo.bra.escala; return [(lon-(l0+l1)/2)*s, -(lat-(a0+a1)/2)*s]; };
{ id: 'mapaB', asset: 'mapa2d', pos: [0,0,0], params: MAPAS.brasil }   // 12 × 11,5 m
```
Câmera: geral em `[0, 9.5, 2]` olhando para o mapa; detalhe com boneco de `altura: 0.9` a 4–5 m. Marque `perto: true` na cena para o `afasta` não empurrar a câmera.

## letras2d
Fileira de **peças de letra** (tipo jogo de palavras) em 3D: cada letra é um bloquinho colorido com a face clara e a letra em preto. Bom para vídeos de **origem de palavra**, gíria, sotaque: a palavra se racha, letras caem, palavras se espremem numa só.
```js
{ id: 'cade', asset: 'letras2d', pos: [0.3, 1.0, 0], params: { texto: 'CADÊ', tamanho: 0.42, espaco: 0.08, cor: '#f2c94c', face: '#fffdf5', letra: '#1a1a1a', apoiada: true } }
```
- A fileira é **centrada** em `pos` e fica de frente para +Z; largura = n·tamanho + (n−1)·espaco (o espaço em branco vira um vão).
- `apoiada: false` = flutuando (sem base). Anime com `anim.pos` (cair, empurrar), `anim.giro` (tombar), `anim.escala` (crescer), `oscila`, e troque palavras com `some`/`aparece` no mesmo lugar.
- **9:16 cabe pouco**: a 6 m a tela mostra só ±1,4 m na horizontal. Palavra de até ~2,4 m (tamanho 0,3–0,44); frase longa em palavras separadas com tamanho 0,16–0,2.

## cartaz2d
`params: { titulo: 'PROCURA-SE', linhas: ['RECOMPENSA', '50 CONTOS'], rosto: true, chapeu: 'couro', poste: true, largura: 0.9 }` — frente para +Z; com `poste: false` vira um papel solto (prenda numa parede).

## bandeirinhas
`params: { de: [-6, 4, 0], para: [6, 4, 0], n: 16, queda: 0.6 }` — varal colorido balançando; as pontas são relativas ao `pos` do asset.

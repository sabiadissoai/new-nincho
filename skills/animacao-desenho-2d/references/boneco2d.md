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

## cartaz2d
`params: { titulo: 'PROCURA-SE', linhas: ['RECOMPENSA', '50 CONTOS'], rosto: true, chapeu: 'couro', poste: true, largura: 0.9 }` — frente para +Z; com `poste: false` vira um papel solto (prenda numa parede).

## bandeirinhas
`params: { de: [-6, 4, 0], para: [6, 4, 0], n: 16, queda: 0.6 }` — varal colorido balançando; as pontas são relativas ao `pos` do asset.

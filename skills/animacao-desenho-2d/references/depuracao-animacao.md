# Depuração da animação do vídeo de referência

Vídeo estudado: 360×640, 30 fps, 72 s (short de história sobre um cangaceiro). Quadros analisados a 1/s e rajadas a 5/s em seis trechos. Copie as **técnicas**, nunca os personagens, o texto ou a marca.

## 1. O que é 2D e o que é 3D
| Camada | Como é feito no original | Como fazer aqui |
|---|---|---|
| Personagens | desenho chapado, traço preto grosso, sem volume; sempre de frente para a câmera (billboard); sombra no chão | `boneco2d` (gira sozinho para a câmera; projeta sombra recortada + sombra de contato) |
| Cenário | 3D low-poly: chão de terra rachada, cercas, cactos, árvores de copa redonda, casas e igreja, rochas vermelhas | assets do catálogo (`arvore_redonda`, `arbusto`, `cerca`, `casa_colonial`, `poste_luz`…) com `chao: 'terra'` |
| Mapa | papel envelhecido, contorno tracejado dos estados, nomes em serifa, bonecos pequenos andando em cima | `mapa2d` (regiões, rota vermelha, raios, pegadas, manchas) |
| Cartaz | papel com "PROCURA-SE", rosto desenhado e valor, depois pregado num poste | `cartaz2d` |
| Texto | só legenda + textos dentro do mundo (mapa, placas, cartaz, documento) | `cartaz2d`, `mapa2d`, `etiqueta`; contador como `destaque` |

## 2. Movimento dos bonecos (rajadas a 5 quadros/s)
- **Correr (0–2,4 s):** pernas de palito alternando em ~3 passos/s, corpo sobe e desce a cada passo, leve inclinação para a frente; **poeirinha** saindo dos pés; a câmera acompanha de lado na altura do quadril. → `corre: [[de, ate]]` + `movimentos` + `poeiraDe(id)` + câmera `travelling` paralela.
- **Frear / parar:** o boneco para de supetão e o rosto troca para susto (olhos arregalados, gotas de suor) → `expressoes: [[t, 'surpreso']]` + `emotes: [[t, t2, 'suor']]`.
- **Parado:** quase não mexe: respiração leve, piscar, cabeça balançando pouco. (O boneco 2D já faz isso sozinho.)
- **Falar:** só a boca abre e fecha (2–3 formas), sem mexer o corpo. → `fala: [[de, ate]]`.
- **Expressões exageradas que trocam numa palavra:** olhos fechados de deboche ("convencido"), olhos enormes de susto, **rosto vermelho de raiva**, choro com lágrima, **olhos de estrela**.
- **Objetos na mão:** fuzil, documento "patente", cartaz. → `item: 'espingarda' | 'papel' | ...`.

## 3. Câmera
| Tempo | Movimento | Aqui |
|---|---|---|
| 0–4 s | acompanha a corrida de lado, baixa (≈ altura do joelho/quadril) | `travelling` com `de`/`para` paralelos ao caminho |
| 6–8 s | sobe e mostra o risco no chão / placas de divisa | `travelling` subindo e olhando para baixo |
| 13–16 s | **dolly-in** até o close do chapéu; estrela **brilha** | `travelling` curto + `emotes: [[t, t2, 'brilho']]` |
| 16–17 s | **alguém passa na frente da lente** e vira a transição | `varre(...)` (boneco correndo a 1 m da câmera em 0,4 s) |
| 22–33 s | praça com multidão; close de reação | plano geral → close; multidão com `bracos_cima`, `interrogacao` |
| 40–45 s | plano geral do cânion ao pôr do sol → **corte seco** para close com olhos de estrela | `tarde`; corte; `expressao: 'olhos_estrela'` + `brilho` |
| 50–54 s | **mapa girando** com o boneco no centro, raios saindo dele, pegadas por todo lado; afasta | `mapa2d` com `raios`, `pegadas`; câmera alta girando e subindo |
| 57–63 s | dois-planos de noite; zoom lento | `nublado` + `pretoebranco`; `travelling` lento |
| 70–72 s | volta ao enquadramento do quadro 1 (loop) | última cena termina na câmera da primeira |

## 4. Ritmo e transições
- ~13 cortes secos em 72 s; o resto é movimento contínuo de câmera. **A imagem muda a cada 1,5–3 s.**
- Transições "por dentro": zoom no chapéu → mapa; cartaz em close → cartaz no poste; boneco passando na frente da lente.
- `flash` curto nos degraus do contador.

## 5. Cor e luz
- Dia quente e saturado (céu azul forte, chão laranja) → pôr do sol laranja/roxo → noite azul → dia no loop.
- Personagens escurecem junto com a cena (no original são pintados à mão; aqui o `boneco2d` lê a luz do sol da cena).

## 6. Efeitos curtos
| Efeito | Onde | Aqui |
|---|---|---|
| brilho em cruz (lens flare) numa estrela | cada degrau do contador | emote `brilho` |
| gotas de suor, "?", "!" acima da cabeça | reações | emotes `suor`, `interrogacao`, `exclamacao` |
| poeirinha | corrida, freada | `poeiraDe(id)` (vapor pequeno) |
| bandeirinhas balançando | praça da vila | `bandeirinhas` |
| clarão de tiro à noite | clímax | `fluxos` `fagulha` curto + `flash` (sem violência explícita) |

## 7. Legenda e tela
Legenda amarela/branca em MAIÚSCULAS, 1–3 palavras, contorno preto grosso, ~66% da altura. Marca d'água pequena no topo (use a do seu canal, se tiver). Nada de título fixo.

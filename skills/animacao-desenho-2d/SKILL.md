---
name: animacao-desenho-2d
description: 'Cria vídeos curtos verticais (Shorts, Reels, TikTok) no estilo "desenho 2D dentro de um mundo 3D": bonecos de papel recortado com contorno preto, cabeça e olhos grandes, perninhas de palito, expressões exageradas (suor, "?", brilho, olhos de estrela, rosto vermelho de raiva) andando, correndo e falando dentro de um cenário 3D completo até o horizonte (cerrado, obra, porto com naus, cidade do interior, Esplanada), com mapa de papel, cartaz de procurado, bandeirinhas, poeirinha, brilho em cruz, "soco" de zoom e gente passando na frente da câmera como transição. Narração com legenda amarela em maiúsculas. Usa o pack world3d (motor 3D) e voz do ElevenLabs. Use esta skill sempre que o usuário pedir um vídeo ou animação "igual / do mesmo jeito / no estilo" do vídeo de referência de história com bonecos desenhados, um short de história, curiosidade, biografia, lenda ou crime contado com bonecos 2D, ou quando falar em "boneco 2D", "desenho", "cartoon", "animação 2D" dentro deste pack, mesmo sem dizer "skill".'
---

# Animação "desenho 2D no mundo 3D"

O vídeo de referência mistura duas coisas: **bonecos desenhados em 2D** (planos chapados com traço preto, sempre de frente para a câmera) e um **mundo 3D low-poly** (chão de terra, árvores, casas, rochas) com luz de sol e sombras. A câmera se move em 3D; os bonecos não giram, só "trocam de desenho" (expressão, boca, braços). É isso que dá a cara de desenho animado barato e expressivo. Esta skill reproduz esse estilo no pack world3d **sem escrever motor novo**: o boneco é um asset de cenário (`boneco2d`) desenhado em `<canvas>` e animado por `update(t)`.

Leia `references/depuracao-animacao.md` para entender cada truque do vídeo original e onde ele aparece. Leia `references/boneco2d.md` antes de montar o storyboard (todas as opções do boneco, do mapa, do cartaz e das bandeirinhas) e `references/paisagens3d.md` para escolher o mundo 3D de cada cena. `references/receitas.md` tem o enquadramento certo para 9:16, cada técnica pronta e as armadilhas já encontradas. O roteiro e o áudio seguem `references/roteiro.md`.

Regras do pack (AGENTE.md) continuam valendo: peça permissão antes de gastar créditos ou instalar; não despeje código no chat; fatos com fonte em `ideia.md`; nunca copie personagens, textos ou marca de outro canal (o estilo é livre, o Lampião e o chapéu dele não).


> **Legendas e listas:** legenda `estilo: "dinamico"` (palavras estourando, sem balão) e, em listas faladas, PNGs pequenos em `sequencia` estourando um a um; era do gelo com `paisagem_era_gelo`, `caverna_interior`, `mamute`, `fogueira_viva`, `forno_barro`. Detalhes em `references/receitas.md` (últimas seções) e exemplo em `examples/cavernas-2d/`.

> **Visual fixo do canal:** tudo **redondo e detalhado**, nada facetado. Use `carro_detalhado`, `casa_interior` (corte de casa de boneca) e os móveis de `detalhados.js`; regras em `references/receitas.md` (seção "tudo redondo e detalhado").

## 0. Instalar (uma vez por pack)

```bash
python3 .claude/skills/animacao-desenho-2d/scripts/instalar.py .
```
Copia `assets/bonecos2d.js` e `assets/paisagens3d.js` para `assets/scenery/`, registra os imports e ensina o validador a contar boneco 2D como personagem. Não toca em `engine/`. Rode de novo se o pack for reinstalado.

## 1. Tema, fatos e roteiro
- Escolha um tema que caiba em **um protagonista + um contador que sobe** (estrelas, dias, estados, prêmios, anos). Pesquise, registre fontes em `projects/<nome>/ideia.md`.
- Escreva o roteiro em batidas (`roteiro.md`) seguindo `references/roteiro.md`: gancho no meio da ação, mistério resolvido em ~5 s, fala curta do personagem com sotaque (outra voz), degraus do contador, "Veja bem:" e uma última frase sem fim que emenda no começo (loop). ~2,6 palavras/s; 45–75 s.

## 2. Voz
- 1 geração por fala (o usuário não quer versões repetidas). Narrador grave e firme; **cada personagem com a sua própria voz** (nunca dois personagens com a mesma), com sotaque coerente (português de Portugal para colonizadores e Dom João, sotaque estrangeiro para estrangeiros, interior/nordestino para o povo). Gere a narração em blocos entre as falas dos personagens, para encaixar cada fala no ponto certo. Peça permissão antes de gastar créditos e diga o custo depois.
- Baixe os mp3 para `audio/`, escreva `audio/falas.json` (formato no topo de `scripts/montar_audio.py`) e rode `python3 <skill>/scripts/montar_audio.py projects/<nome>` → `narracao.wav`, `palavras.json`, `frases.json`.

## 3. Storyboard (gerado por código)
Copie `assets/ajudantes.mjs` para a pasta do projeto e escreva `gerar-storyboard.mjs` (exemplos completos: `projects/brasilia-2d/gerar-storyboard.mjs` e `projects/capitais-2d/gerar-storyboard.mjs`, este com uma voz por personagem; cópias em `examples/` desta skill). O essencial do estilo:
- **Cenário 3D completo em toda cena**: um asset `paisagem_*` (`paisagem('cerrado' | 'obra' | 'esplanada' | 'rio_antigo' | 'porto_colonial' | 'cidade_interior', {...})` do `ajudantes.mjs`) dá chão com manchas e relevo, vegetação/construções densas e horizonte de verdade. Nunca deixe cena só com chão liso + colinas padrão: o usuário reprovou isso ("cenário plano, sem horizonte"). Por cima, ponha os assets do catálogo que **agem** perto da câmera (escavadeira, betoneira, prédio em `etapa`, caminhão). Termine com `liberarPaisagens(cenas)`: ele abre a área da ação e o corredor câmera→alvo para nada da paisagem tapar os bonecos.
- **Bonecos 2D em toda cena** (`B2D(...)`), cada um com pelo menos uma linha do tempo: `fala`, `anda`/`corre`, `gestos`, `expressoes` ou `emotes`. Quem fala tem `fala` só nos tempos da própria voz.
- **Câmera baixa** (0,6–1,2 m), perto (3–6 m) e quase sempre se mexendo (`travelling` curto). Planos: médio de 2–3 bonecos, close de rosto, geral com multidão, mapa visto de cima/inclinado.
- **Imagem muda a cada 1,5–3 s** (corte, travelling ou transição de varredura `varre(...)`); `flash` nos degraus do contador.
- **Arco de luz**: `dia` → `tarde` (degraus finais) → `nublado` + `pretoebranco` (virada) → `dia` no loop. A cor dos bonecos acompanha a luz sozinha.
- **Ênfase na palavra-chave**: `soco(...)` (zoom rápido) no fim de cena, emote `brilho` numa estrela/objeto, `olhos_estrela`, `exclamacao`, `suor`.
- **Texto na tela só dentro do mundo**: `cartaz2d`, `mapa2d`, `etiqueta`; o contador como `destaque` + ícone `relogio` espalhados com `distribuir(...)`.
- **Mapa detalhado e peças de letra**: para mostrar um lugar de verdade, gere contornos reais com `scripts/gerar_mapas.py` (Natural Earth) e use os parâmetros novos do `mapa2d` (mar, grade, estados, pinos, rosa dos ventos); para vídeo de origem de palavra, use `letras2d` (palavra em blocos que racha, cai, é esmagada). Detalhes em `references/boneco2d.md` e a receita em `references/receitas.md`.
- **Voz**: o narrador é sempre o mesmo em todos os vídeos (`config/canal.json` → `vozes.narrador`); personagem que fala ganha outra voz (`vozes.personagens`).
- Legenda: `{ ativo: true, palavrasPorBloco: 2, maiusculas: true, corDestaque: '#ffd60a', posicaoY: 0.66 }`.
- Final: `liberarPaisagens(limitarAoIntervalo(costurar(cenas, DUR)))` e a última cena terminando no **mesmo enquadramento da primeira**.

## 4. Conferir e renderizar
1. `node tools/validar.mjs projects/<nome>` até zerar erros (avisos de "muitos destaques" e "sem pergunta final" são esperados neste formato).
2. `node <skill>/scripts/checar_colisoes.mjs projects/<nome>` até dizer "Nenhum boneco atravessando objetos" (testa o plano de cada boneco contra cada peça de cada objeto ao longo da cena).
3. `node tools/render.mjs projects/<nome> --quadros` e **olhe os quadros** com a lista de `references/receitas.md` (boneco cortado, câmera mirando o vazio, multidão na frente de quem importa, partícula gigante, cartaz atrás do poste, horizonte sem chapada/morro, árvore tapando a câmera). Corrija e repita.
4. Render final em blocos (aguenta reinício do contêiner): `bash <skill>/scripts/render_partes.sh projects/<nome> 10` em segundo plano. ~1,5–2 s por quadro na CPU: 45 s de vídeo ≈ 35–45 min.

## 5. Entrega
`render/video.mp4` + `postagem.md` (título, descrição, comentário fixado). Avise que o contêiner é temporário: baixar vídeo, projeto e a skill.

## Limites honestos
- O boneco é desenhado por código (traço uniforme), não à mão: o resultado lembra o original, mas é mais limpo e geométrico.
- Não há noite de verdade no motor (só `dia`, `tarde`, `nublado`, `chuva`); para "noite" use `nublado` + `pretoebranco` ou `chuva`.
- Sem música nem efeitos sonoros no pack; só a narração.

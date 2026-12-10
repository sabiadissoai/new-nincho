# Roteiro e áudio no formato do vídeo de referência

## Estrutura (45–75 s, ~2,6 palavras/s)
| Batida | Duração | O que faz |
|---|---|---|
| Gancho em ação | 0–4 s | começa no meio de uma cena estranha (perseguição, alguém apontando para o nada). Nada de "oi pessoal". |
| Respiro | 0,3 s | meio segundo de silêncio depois do gancho |
| Fala do personagem | 2–3 s | uma frase curta, com sotaque/jeito próprio, **outra voz** |
| Mistério resolvido | ~2 s | "O risco era a divisa." — responde o gancho em uma frase |
| Regra do jogo | 4–5 s | o contexto mínimo (geralmente no **mapa**) |
| Degraus do contador | 4–5 degraus de 3–8 s | cada um começa com o contador ("Faltam quinhentos.", "Quarta estrela.") e sobe a aposta |
| "Veja bem:" | 2–3 s | a virada/ironia |
| Clímax + moral | 5–8 s | o fato mais surpreendente, dito em uma frase seca |
| Loop | 2–3 s | frase que fica sem fim ("E pensar que...", "...e disse:") e emenda na primeira |

Frases de até ~15 palavras, presente do indicativo, números por extenso, uma única pergunta retórica no máximo. Verifique os fatos e marque dramatizações.

## Voz
- Narrador: **sempre a mesma voz em todos os vídeos do canal** (`config/canal.json` → `vozes.narrador.voiceId`); masculino, grave, ritmo rápido e firme (ElevenLabs `eleven_v4`, tags no início: `[narrador de história, sério, ritmo firme]`). Nunca troque a voz do narrador.
- Personagem que fala na história: **outra voz** (lista em `config/canal.json` → `vozes.personagens`; o mesmo personagem mantém a mesma voz no vídeo inteiro).
- Personagem: outra voz, com emoção marcada (`[animado, gritando ao ar livre]`, `[debochado, sotaque nordestino]`).
- **1 geração por fala**, sem variações extras. Peça permissão antes e informe os créditos gastos.

## Mixagem (`scripts/montar_audio.py`)
Voz em ~−17 dB; se houver trilha (`trilha` no `falas.json`), ela fica 10–12 dB abaixo e abaixa sozinha quando a voz entra. O script tira as tags `[...]` das palavras e gera `palavras.json` (legenda) e `frases.json` (para cortar as cenas).

#!/usr/bin/env bash
# Renderiza um projeto world3d em blocos (padrão: 10 s), retomando de onde parou se for rodado de novo.
# Uso (da raiz do pack): bash <skill>/scripts/render_partes.sh projects/<nome> [segundos_por_bloco]
# Saída: projects/<nome>/render/video.mp4 (vídeo das partes + narracao.wav).
set -euo pipefail
PROJ="${1:?uso: render_partes.sh projects/<nome> [segundos]}"
BLOCO="${2:-10}"
SB="$PROJ/storyboard.json"
DIR="$PROJ/render/partes"
mkdir -p "$DIR"
DUR=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$SB','utf8')).duracao)")
FPS=$(node -e "const s=JSON.parse(require('fs').readFileSync('$SB','utf8'));console.log((s.formato&&s.formato.fps)||30)")
N=$(node -e "console.log(Math.ceil($DUR/$BLOCO))")
LISTA="$DIR/lista.txt"; : > "$LISTA"
for ((i=0; i<N; i++)); do
  DE=$(node -e "console.log($i*$BLOCO)")
  ATE=$(node -e "console.log(Math.min(($i+1)*$BLOCO,$DUR))")
  ARQ="$DIR/parte$(printf %03d $i).mp4"
  ESPERADO=$(node -e "console.log(Math.round(($ATE-$DE)*$FPS))")
  OK=0
  if [[ -f "$ARQ" ]]; then
    Q=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$ARQ" 2>/dev/null || echo 0)
    [[ "$Q" == "$ESPERADO" ]] && OK=1
  fi
  if [[ $OK == 1 ]]; then echo "bloco $i ($DE–$ATE s): já pronto"; else
    echo "bloco $i ($DE–$ATE s): renderizando $ESPERADO quadros..."
    node tools/render.mjs "$PROJ" --de "$DE" --ate "$ATE" --saida "$ARQ" 2>&1 | tr '\r' '\n' | grep -E "Pronto|Erro|rro" || true
  fi
  echo "file '$(basename "$ARQ")'" >> "$LISTA"
done
ffmpeg -v error -y -f concat -safe 0 -i "$LISTA" -map 0:v -c copy "$DIR/so_video.mp4"
if [[ -f "$PROJ/narracao.wav" ]]; then
  ffmpeg -v error -y -i "$DIR/so_video.mp4" -i "$PROJ/narracao.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t "$DUR" -movflags +faststart "$PROJ/render/video.mp4"
else
  cp "$DIR/so_video.mp4" "$PROJ/render/video.mp4"
fi
ffprobe -v error -show_entries format=duration:stream=codec_type,nb_frames -of compact "$PROJ/render/video.mp4"
echo "Pronto: $PROJ/render/video.mp4"

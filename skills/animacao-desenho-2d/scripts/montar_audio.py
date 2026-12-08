#!/usr/bin/env python3
"""Monta a narração final de um short a partir de clipes de voz separados.

Uso: python3 montar_audio.py projects/<nome>

Lê projects/<nome>/audio/falas.json neste formato:
{
  "duracao": 70.0,                       # duração total do vídeo (s)
  "trilha": {"arquivo": "trilha.mp3", "abaixo_db": 12},   # opcional (música livre de direitos)
  "falas": [
    {"id": "narrador1", "arquivo": "narrador1.mp3", "inicio": 0.3, "quem": "narrador",
     "efeito": "nenhum",                 # nenhum | radio | tv (filtra o timbre)
     "volume": 1.0,
     "velocidade": 1.0,                  # opcional: acelera/desacelera a fala (atempo), sem mudar o tom
     "corta_inicio": true,               # opcional: corta o silêncio antes da 1ª palavra (padrão: sim)
     "palavras": [["Naquela", 0.08, 0.40], ["manhã,", 0.48, 1.04]]}   # tempos relativos ao clipe
  ]
}
"palavras" vem direto do campo "words" do ElevenLabs (text, start, end). Palavras entre
colchetes (tags do eleven_v4, como "[sério,") são descartadas automaticamente.

Escreve em projects/<nome>/: narracao.wav, palavras.json e frases.json.
"""
import json
import os
import re
import subprocess
import sys


def limpar(palavras):
    out, dentro = [], False
    for p, a, b in palavras:
        if p.startswith("["):
            dentro = True
        if not dentro:
            out.append((p, a, b))
        if p.endswith("]"):
            dentro = False
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    proj = sys.argv[1]
    cfg = json.load(open(os.path.join(proj, "audio", "falas.json"), encoding="utf-8"))
    dur = float(cfg["duracao"])
    falas = cfg["falas"]

    entradas, filtros, rotulos = [], [], []
    palavras, frases = [], []
    for i, f in enumerate(falas):
        entradas += ["-i", os.path.join(proj, "audio", f["arquivo"])]
        ms = int(round(f["inicio"] * 1000))
        ef = f.get("efeito", "nenhum")
        cadeia = []
        pal = limpar(f["palavras"])
        vel = float(f.get("velocidade", 1.0))
        corte = max(0.0, pal[0][1] - 0.04) if (pal and f.get("corta_inicio", True)) else 0.0
        if corte > 0:
            cadeia.append(f"atrim=start={corte:.3f},asetpts=PTS-STARTPTS")
        if abs(vel - 1.0) > 1e-3:
            cadeia.append(f"atempo={vel:.4f}")
        if ef == "radio":
            cadeia.append("highpass=f=400,lowpass=f=3000,acrusher=bits=10:mix=0.25")
        elif ef == "tv":
            cadeia.append("highpass=f=300,lowpass=f=3400")
        cadeia.append("aformat=sample_rates=44100:channel_layouts=stereo")
        cadeia.append(f"adelay={ms}|{ms}")
        cadeia.append(f"volume={f.get('volume', 1.0)}")
        filtros.append(f"[{i}]{','.join(cadeia)}[v{i}]")
        rotulos.append(f"[v{i}]")

        ws = [{"palavra": p, "inicio": round((a - corte) / vel + f["inicio"], 3), "fim": round((b - corte) / vel + f["inicio"], 3)}
              for p, a, b in pal]
        palavras += ws
        # quebra em frases pela pontuação final
        atual = []
        for w in ws:
            atual.append(w)
            if re.search(r"[.!?…]$", w["palavra"]):
                frases.append(atual)
                atual = []
        if atual:
            frases.append(atual)

    n = len(falas)
    # base de silêncio do tamanho do vídeo: ancora o tempo zero (sem ela o amix começa na
    # primeira fala e adianta tudo quando a primeira fala não começa em 0)
    filtros.append(f"anullsrc=r=44100:cl=stereo,atrim=0:{dur}[base]")
    mix = f"[base]{''.join(rotulos)}amix=inputs={n + 1}:normalize=0:duration=first[voz]"
    filtros.append(mix)
    saida = "[voz]"
    trilha = cfg.get("trilha")
    if trilha:
        entradas += ["-stream_loop", "-1", "-i", os.path.join(proj, "audio", trilha["arquivo"])]
        db = -abs(float(trilha.get("abaixo_db", 12))) - 6
        filtros.append(f"[{n}]volume={db}dB[tr]")
        filtros.append("[voz]asplit=2[voz1][chave]")
        filtros.append("[tr][chave]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[trd]")
        filtros.append("[voz1][trd]amix=inputs=2:normalize=0[mix]")
        saida = "[mix]"
    filtros.append(f"{saida}apad=whole_dur={dur},atrim=0:{dur}[out]")

    cmd = ["ffmpeg", "-v", "error", "-y", *entradas, "-filter_complex", ";".join(filtros),
           "-map", "[out]", "-ar", "44100", "-ac", "2", os.path.join(proj, "narracao.wav")]
    subprocess.run(cmd, check=True)

    palavras.sort(key=lambda w: w["inicio"])
    json.dump(palavras, open(os.path.join(proj, "palavras.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    fr = [{"n": i + 1, "texto": " ".join(w["palavra"] for w in f), "inicio": f[0]["inicio"], "fim": f[-1]["fim"]}
          for i, f in enumerate(sorted(frases, key=lambda f: f[0]["inicio"]))]
    json.dump(fr, open(os.path.join(proj, "frases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"ok: narracao.wav ({dur}s), {len(palavras)} palavras, {len(fr)} frases")
    for f in fr:
        print(f"  [{f['inicio']:6.2f}-{f['fim']:6.2f}] {f['texto']}")


if __name__ == "__main__":
    main()

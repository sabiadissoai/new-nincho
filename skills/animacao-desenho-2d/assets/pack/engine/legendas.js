// Legendas estilo "Shorts": poucas palavras por vez, em caixa alta, com a palavra falada em destaque.
// Entrada: palavras = [{ palavra, inicio, fim }] (segundos) — gerado por `node tools/voz.mjs gerar`.

export function criarLegendas(container, palavras, cfg = {}) {
  const porBloco = cfg.palavrasPorBloco ?? 1; // padrão: uma palavra por vez, como nos Shorts de referência
  const maiusculas = cfg.maiusculas ?? false; // padrão: frase normal, como nos Shorts de referência
  const fimDeFrase = /[.!?…]+["”')\]]*$/;
  const dinamico = (cfg.estilo || 'simples') === 'dinamico';
  const limpa = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const enfase = new Set((cfg.enfase || []).map(limpa));
  const corEnfase = cfg.corEnfase || '#ff4d6d';

  const blocos = [];
  let atual = [];
  for (const w of palavras) {
    atual.push(w);
    const quebra = fimDeFrase.test(w.palavra) || (/[,;:]$/.test(w.palavra) && atual.length >= 2) || atual.length >= porBloco;
    if (quebra) { blocos.push(atual); atual = []; }
  }
  if (atual.length) blocos.push(atual);

  const janelas = blocos.map((b, i) => {
    const de = b[0].inicio - 0.04;
    const fimFala = b[b.length - 1].fim + 0.35;
    const proximo = blocos[i + 1] ? blocos[i + 1][0].inicio - 0.04 : Infinity;
    return { de, ate: Math.min(fimFala, proximo) };
  });

  container.className = dinamico ? 'legenda dinamica' : 'legenda';
  if (cfg.corDestaque) container.style.setProperty('--destaque', cfg.corDestaque);
  if (cfg.tamanho) container.style.setProperty('--tam-legenda', String(cfg.tamanho));
  if (cfg.posicaoY !== undefined) container.style.setProperty('--pos-legenda', String(cfg.posicaoY));

  let blocoAtual = -2;
  let spans = [];

  function mostrar(i) {
    container.textContent = '';
    spans = blocos[i].map((w) => {
      const s = document.createElement('span');
      const txt = dinamico ? w.palavra.replace(/[,;:]+$/, '') : w.palavra;
      s.textContent = maiusculas ? txt.toUpperCase() : txt;
      if (dinamico && enfase.has(limpa(w.palavra))) { s.classList.add('enfase'); s.style.setProperty('--enfase', corEnfase); }
      container.appendChild(s);
      container.appendChild(document.createTextNode(' '));
      return s;
    });
  }

  // Legenda dinâmica: cada palavra entra com um "pulo" na hora em que é falada (karaokê), a palavra falada
  // fica colorida e maior, o bloco ganha uma leve inclinação. Tudo calculado a partir de t (quadro a quadro).
  const back = (x) => { const c = 2.2; const k = x - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
  function animar(t, i, ws, ativa) {
    const incl = ((i * 37) % 5 - 2) * 0.9;
    container.style.transform = `translateX(-50%) rotate(${incl}deg)`;
    spans.forEach((s, k) => {
      const dt = t - ws[k].inicio;
      if (dt < -0.02) { s.style.opacity = '0'; s.style.transform = 'scale(0.3)'; return; }
      const e = Math.min(1, Math.max(0, (dt + 0.02) / 0.2));
      const esc = 0.3 + 0.7 * back(e);
      const destaque = k === ativa ? 1.12 : 1;
      const sobe = (1 - Math.min(1, e * 1.4)) * 0.35;
      const gira = k === ativa ? ((k + i) % 2 ? 3 : -3) : 0;
      s.style.opacity = String(Math.min(1, e * 2.5));
      s.style.transform = `translateY(${sobe}em) rotate(${gira}deg) scale(${(esc * destaque).toFixed(3)})`;
    });
  }

  return {
    atualizar(t) {
      let i = -1;
      for (let k = 0; k < janelas.length; k++) {
        if (t >= janelas[k].de && t < janelas[k].ate) { i = k; break; }
      }
      if (i !== blocoAtual) {
        blocoAtual = i;
        if (i < 0) { container.textContent = ''; container.style.visibility = 'hidden'; spans = []; }
        else { container.style.visibility = 'visible'; mostrar(i); }
      }
      if (i >= 0) {
        const ws = blocos[i];
        let ativa = -1;
        for (let k = 0; k < ws.length; k++) if (ws[k].inicio <= t) ativa = k;
        spans.forEach((s, k) => s.classList.toggle('ativa', k === ativa));
        if (dinamico) animar(t, i, ws, ativa);
      }
    },
  };
}

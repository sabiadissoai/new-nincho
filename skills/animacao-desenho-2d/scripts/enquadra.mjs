// Uso: node <skill>/scripts/enquadra.mjs projects/<nome>/storyboard.json [graus=11.5]
// lista bonecos fora do quadro (ângulo lateral > LIM graus) em cada cena
import fs from 'node:fs';
const sb = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const LIM = +(process.argv[3] || 11.5);
sb.cenas.forEach((c, i) => {
  const cam = c.camera; if (!cam) return;
  const vistas = cam.tipo === 'travelling' ? [cam.de, cam.para] : [cam];
  const prob = [];
  for (const o of c.objetos || []) {
    if (o.asset !== 'boneco2d') continue;
    const pts = [o.pos, ...(o.movimentos || []).map((m) => [m.para[0], 0, m.para[1]])];
    for (const v of vistas) for (const p of pts) {
      const dx = v.olha[0] - v.pos[0], dz = v.olha[2] - v.pos[2], L = Math.hypot(dx, dz);
      const ux = dx / L, uz = dz / L;
      const px = p[0] - v.pos[0], pz = p[2] - v.pos[2];
      const prof = px * ux + pz * uz, lat = px * uz - pz * ux;
      const ang = Math.atan2(Math.abs(lat), prof) * 180 / Math.PI;
      if (prof < 0.5 || ang > LIM) prob.push(`${o.id}@${p.map((x) => x.toFixed(1))} ${ang.toFixed(0)}° prof ${prof.toFixed(1)}`);
    }
  }
  if (prob.length) console.log(`cena${String(i + 1).padStart(2, '0')} t=${c.inicio.toFixed(1)}: ${[...new Set(prob)].join(' | ')}`);
});

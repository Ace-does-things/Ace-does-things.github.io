// Launch Complex 1. Drawn in pad-local meters: origin on the ground at the pad
// center, -y up, +x east. Colors are dimmed by the sun so the pad goes dark at night.

function shade(hex, k) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
}

/** Overlay concrete grain onto a shape. `path` builds the shape's path. */
function concrete(ctx, pat, path, alpha = 0.9) {
  if (!pat) return;
  ctx.save();
  path();
  ctx.clip();
  ctx.globalAlpha = alpha * 0.7;
  ctx.fillStyle = pat;
  ctx.fillRect(-60, -60, 120, 70);
  ctx.restore();
}

export function drawLaunchpad(ctx, deck, light, t, armRetract, lx, pat) {
  const k = 0.22 + 0.78 * light; // overall light
  const side = (base, lit) => shade(base, k * (lit ? 1 : 0.78));

  // --- apron + flame trench
  ctx.fillStyle = side('#8d8a83', true);
  ctx.fillRect(-36, -0.5, 72, 0.6);
  ctx.fillStyle = side('#6f6c66', true);
  ctx.fillRect(-36, -0.5, 72, 0.12);
  concrete(ctx, pat, () => {
    ctx.beginPath();
    ctx.rect(-36, -0.5, 72, 0.6);
  });
  ctx.fillStyle = shade('#1d1b19', k);
  ctx.fillRect(-2.6, -0.45, 5.2, 0.55);
  // flame deflector wedge
  ctx.fillStyle = side('#55524d', lx > 0);
  ctx.beginPath();
  ctx.moveTo(-2.4, 0.1);
  ctx.lineTo(0, -0.35);
  ctx.lineTo(2.4, 0.1);
  ctx.fill();

  // --- pad deck on pillars
  ctx.fillStyle = side('#77746e', true);
  for (const x of [-6.2, -3.2, 2.6, 5.6]) ctx.fillRect(x, -deck, 0.6, deck - 0.4);
  ctx.fillStyle = side('#a29f97', true);
  ctx.fillRect(-7, -deck, 14, 0.55);
  concrete(ctx, pat, () => {
    ctx.beginPath();
    for (const x of [-6.2, -3.2, 2.6, 5.6]) ctx.rect(x, -deck, 0.6, deck - 0.4);
    ctx.rect(-7, -deck, 14, 0.55);
  });
  ctx.fillStyle = side('#5d5a55', false);
  ctx.fillRect(-7, -deck + 0.45, 14, 0.1);
  // exhaust hole in the deck
  ctx.fillStyle = shade('#1a1816', k);
  ctx.fillRect(-1.1, -deck + 0.05, 2.2, 0.5);
  // hold-down posts
  ctx.fillStyle = side('#3c3f44', true);
  ctx.fillRect(-1.55, -deck - 0.5, 0.3, 0.5);
  ctx.fillRect(1.25, -deck - 0.5, 0.3, 0.5);

  // --- service tower (lattice)
  const tx0 = -6.8;
  const tw = 2.4;
  const th = 24;
  ctx.strokeStyle = side('#c2442b', lx < 0);
  ctx.lineWidth = 0.16;
  ctx.beginPath();
  ctx.moveTo(tx0, -deck);
  ctx.lineTo(tx0, -deck - th);
  ctx.moveTo(tx0 + tw, -deck);
  ctx.lineTo(tx0 + tw, -deck - th);
  ctx.stroke();
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  for (let y = 0; y < th; y += 2) {
    const a = -deck - y;
    ctx.moveTo(tx0, a);
    ctx.lineTo(tx0 + tw, a);
    ctx.moveTo(tx0, a);
    ctx.lineTo(tx0 + tw, a - 2);
    ctx.moveTo(tx0 + tw, a);
    ctx.lineTo(tx0, a - 2);
  }
  ctx.stroke();
  // tower top deck + crane
  ctx.fillStyle = side('#9d3a26', true);
  ctx.fillRect(tx0 - 0.4, -deck - th - 0.4, tw + 0.8, 0.45);
  ctx.strokeStyle = side('#d8b23a', true);
  ctx.lineWidth = 0.12;
  ctx.beginPath();
  ctx.moveTo(tx0 + tw / 2, -deck - th - 0.4);
  ctx.lineTo(tx0 + tw / 2, -deck - th - 3.2);
  ctx.lineTo(tx0 + tw + 4.5, -deck - th - 1.4);
  ctx.stroke();

  // --- swing arms to the rocket (retract after liftoff)
  const reach = (1 - armRetract) * 4.9 + armRetract * 1.0;
  ctx.fillStyle = side('#b8b3a8', true);
  for (const y of [6.2, 12.4]) {
    ctx.fillRect(tx0 + tw, -deck - y, reach, 0.35);
    // umbilical hose
    ctx.strokeStyle = shade('#2b2b2b', k);
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(tx0 + tw + reach * 0.3, -deck - y + 0.35);
    ctx.quadraticCurveTo(tx0 + tw + reach * 0.7, -deck - y + 1.1, tx0 + tw + reach, -deck - y + 0.35);
    ctx.stroke();
  }

  // --- lightning mast + catenary wire
  ctx.fillStyle = side('#8e8b85', true);
  ctx.fillRect(13.8, -38, 0.35, 38);
  ctx.strokeStyle = shade('#4a4a4a', k);
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  ctx.moveTo(14, -38);
  ctx.quadraticCurveTo(2, -27, tx0 + tw / 2, -deck - th - 3.2);
  ctx.stroke();

  // --- water tower (sound suppression)
  ctx.fillStyle = side('#8a877f', true);
  for (const x of [23.6, 27.8]) ctx.fillRect(x, -14, 0.35, 14);
  ctx.strokeStyle = side('#8a877f', true);
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.moveTo(23.8, -2);
  ctx.lineTo(28, -12);
  ctx.moveTo(28, -2);
  ctx.lineTo(23.8, -12);
  ctx.stroke();
  const tg = ctx.createLinearGradient(22.5, 0, 29.2, 0);
  tg.addColorStop(0, shade('#e6e3da', k * (lx < 0 ? 1 : 0.6)));
  tg.addColorStop(1, shade('#e6e3da', k * (lx > 0 ? 1 : 0.6)));
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.ellipse(25.85, -16.5, 3.4, 3.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- blockhouse
  ctx.fillStyle = side('#9b978c', true);
  ctx.beginPath();
  ctx.moveTo(-31, -0.5);
  ctx.lineTo(-31, -3.4);
  ctx.quadraticCurveTo(-25, -5.6, -19, -3.4);
  ctx.lineTo(-19, -0.5);
  ctx.fill();
  concrete(ctx, pat, () => {
    ctx.beginPath();
    ctx.moveTo(-31, -0.5);
    ctx.lineTo(-31, -3.4);
    ctx.quadraticCurveTo(-25, -5.6, -19, -3.4);
    ctx.lineTo(-19, -0.5);
  });
  ctx.fillStyle = light < 0.35 ? 'rgba(255,214,140,0.95)' : shade('#2c3640', k);
  ctx.fillRect(-27.4, -2.4, 0.9, 0.5);
  ctx.fillRect(-24.4, -2.4, 0.9, 0.5);

  // --- floodlight pole
  ctx.fillStyle = side('#7c7a75', true);
  ctx.fillRect(17.2, -16, 0.25, 16);
  ctx.fillRect(16.4, -16.4, 1.9, 0.5);

  // --- night lights (additive)
  const night = Math.max(0, 1 - light * 2.2);
  const blink = 0.5 + 0.5 * Math.sin(t * 3.2);
  ctx.globalCompositeOperation = 'lighter';
  if (night > 0) {
    glow(ctx, 17.3, -16.1, 7, `rgba(255,236,200,${0.5 * night})`);
    glow(ctx, -25, -2.2, 3.5, `rgba(255,200,120,${0.35 * night})`);
  }
  glow(ctx, tx0 + tw / 2, -deck - th - 3.3, 1.4, `rgba(255,40,30,${(0.35 + 0.65 * night) * blink})`);
  glow(ctx, 14, -38.2, 1.2, `rgba(255,40,30,${(0.35 + 0.65 * night) * (1 - blink)})`);
  ctx.globalCompositeOperation = 'source-over';
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

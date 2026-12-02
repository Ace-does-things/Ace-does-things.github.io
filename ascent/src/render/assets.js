// Bitmap textures (CC0, from ambientCG; see assets/CREDITS.md). esbuild inlines
// them as data URLs, so the hosted build and the single-file build both work offline.
import soil from '../../assets/tex-soil.jpg';
import concrete from '../../assets/tex-concrete.jpg';
import panel from '../../assets/tex-panel.jpg';

export const TEX_URLS = { soil, concrete, panel };
export const TEX = {};

/**
 * Turn a mid-grey detail map into a transparent grain layer: lighter pixels become
 * white with alpha, darker ones black with alpha. Drawn with normal blending it
 * looks like an overlay blend but uses the fastest compositing path.
 */
function toGrain(img, strength = 1) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = (p[i] - 128) / 128;
    const a = Math.min(1, Math.abs(v) * strength);
    const w = v > 0 ? 255 : 0;
    p[i] = p[i + 1] = p[i + 2] = w;
    p[i + 3] = a * 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function loadTextures() {
  return Promise.all(
    Object.entries(TEX_URLS).map(
      ([k, url]) =>
        new Promise((res) => {
          const im = new Image();
          im.onload = () => {
            TEX[k] = im;
            if (k !== 'panel') TEX[`${k}Grain`] = toGrain(im, k === 'soil' ? 1.1 : 1.6);
            res();
          };
          im.onerror = () => res(); // the game still runs without a texture
          im.src = url;
        }),
    ),
  );
}

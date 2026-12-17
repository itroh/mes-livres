// Détourage d'une couverture : ramener les quatre coins vus sur la photo à un rectangle droit.
// Sans dépendance, pour tourner aussi bien dans le téléphone (ImageData, 4 canaux) que dans un script (sharp, 3 canaux).

export type Point = { x: number; y: number };
/** Les coins de la couverture sur la photo, dans le sens des aiguilles d'une montre depuis le haut à gauche. */
export type Coins = { haut_gauche: Point; haut_droit: Point; bas_droit: Point; bas_gauche: Point };
export type Pixels = { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * La transformation projective qui envoie le carré unité (0,0) (1,0) (1,1) (0,1) sur les quatre coins
 * (Heckbert, « Fundamentals of Texture Mapping », 1989) : elle redresse aussi une photo prise de biais.
 */
export function projection(c: Coins): (u: number, v: number) => Point {
  const [p0, p1, p2, p3] = [c.haut_gauche, c.haut_droit, c.bas_droit, c.bas_gauche];
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = det ? (dx3 * dy2 - dx2 * dy3) / det : 0;
  const h = det ? (dx1 * dy3 - dx3 * dy1) / det : 0;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + h * p3.x;
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + h * p3.y;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return { x: (a * u + b * v + p0.x) / w, y: (d * u + e * v + p0.y) / w };
  };
}

/** Des coins plausibles : dans l'image, et une couverture d'au moins un dixième de sa largeur et de sa hauteur. */
export function coinsValides(c: Coins, largeur: number, hauteur: number): boolean {
  const points = [c.haut_gauche, c.haut_droit, c.bas_droit, c.bas_gauche];
  if (!points.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y) && p.x >= -2 && p.y >= -2 && p.x <= largeur + 2 && p.y <= hauteur + 2)) return false;
  return Math.min(distance(c.haut_gauche, c.haut_droit), distance(c.bas_gauche, c.bas_droit)) > largeur / 10 &&
    Math.min(distance(c.haut_gauche, c.bas_gauche), distance(c.haut_droit, c.bas_droit)) > hauteur / 10;
}

/** La couverture redressée, à la hauteur demandée ; ses proportions viennent de la longueur moyenne de ses bords.
 * marge : la part rognée sur chaque bord (0,015 = 1,5 %), pour ne pas garder un liseré de tranche ou de fond. */
export function redresser(source: Pixels, c: Coins, hauteurVoulue: number, marge = 0): Pixels {
  const largeurVue = (distance(c.haut_gauche, c.haut_droit) + distance(c.bas_gauche, c.bas_droit)) / 2;
  const hauteurVue = (distance(c.haut_gauche, c.bas_gauche) + distance(c.haut_droit, c.bas_droit)) / 2;
  const height = Math.round(hauteurVoulue);
  const width = Math.max(1, Math.round((hauteurVoulue * largeurVue) / hauteurVue));
  const { channels } = source;
  const data = new Uint8ClampedArray(width * height * channels);
  const vers = projection(c);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const { x, y } = vers(marge + ((1 - 2 * marge) * (i + 0.5)) / width, marge + ((1 - 2 * marge) * (j + 0.5)) / height);
      // Interpolation bilinéaire entre les quatre pixels voisins, bornée aux bords de la photo.
      const x0 = Math.min(source.width - 1, Math.max(0, Math.floor(x - 0.5)));
      const y0 = Math.min(source.height - 1, Math.max(0, Math.floor(y - 0.5)));
      const x1 = Math.min(source.width - 1, x0 + 1), y1 = Math.min(source.height - 1, y0 + 1);
      const fx = Math.min(1, Math.max(0, x - 0.5 - x0)), fy = Math.min(1, Math.max(0, y - 0.5 - y0));
      for (let k = 0; k < channels; k++) {
        const px = (xx: number, yy: number) => source.data[(yy * source.width + xx) * channels + k];
        data[(j * width + i) * channels + k] =
          px(x0, y0) * (1 - fx) * (1 - fy) + px(x1, y0) * fx * (1 - fy) + px(x0, y1) * (1 - fx) * fy + px(x1, y1) * fx * fy;
      }
    }
  }
  return { data, width, height, channels };
}

/**
 * Un contraste automatique léger : la luminosité est étirée pour que le 1 % le plus sombre devienne noir et le 1 % le plus clair blanc.
 * Les canaux au-delà du troisième (l'opacité d'une ImageData) ne bougent pas.
 */
export function etirerContraste(p: Pixels): Pixels {
  const n = p.width * p.height;
  const lum = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const o = i * p.channels;
    lum[Math.round(p.channels >= 3 ? 0.299 * p.data[o] + 0.587 * p.data[o + 1] + 0.114 * p.data[o + 2] : p.data[o])]++;
  }
  const seuil = (part: number) => {
    let cumul = 0;
    for (let v = 0; v < 256; v++) if ((cumul += lum[v]) >= n * part) return v;
    return 255;
  };
  const bas = seuil(0.01), haut = seuil(0.99);
  if (haut - bas < 10) return p; // image presque uniforme : rien à étirer
  const data = new Uint8ClampedArray(p.data);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < Math.min(3, p.channels); k++) {
      const o = i * p.channels + k;
      data[o] = ((p.data[o] - bas) * 255) / (haut - bas);
    }
  }
  return { ...p, data };
}

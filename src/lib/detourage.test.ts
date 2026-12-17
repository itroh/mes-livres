import { test } from "node:test";
import assert from "node:assert/strict";
import { projection, coinsValides, redresser, etirerContraste, type Coins } from "./detourage.ts";

const rectangle = (x0: number, y0: number, x1: number, y1: number): Coins => ({
  haut_gauche: { x: x0, y: y0 }, haut_droit: { x: x1, y: y0 }, bas_droit: { x: x1, y: y1 }, bas_gauche: { x: x0, y: y1 },
});

test("projection : les coins du carré unité tombent sur les quatre coins, même de biais", () => {
  const biais: Coins = { haut_gauche: { x: 10, y: 20 }, haut_droit: { x: 90, y: 5 }, bas_droit: { x: 100, y: 120 }, bas_gauche: { x: 0, y: 100 } };
  const p = projection(biais);
  for (const [u, v, attendu] of [[0, 0, biais.haut_gauche], [1, 0, biais.haut_droit], [1, 1, biais.bas_droit], [0, 1, biais.bas_gauche]] as const) {
    const r = p(u, v);
    assert.ok(Math.abs(r.x - attendu.x) < 1e-9 && Math.abs(r.y - attendu.y) < 1e-9, `${u},${v}`);
  }
});

test("coinsValides : refuse des coins hors de l'image ou une couverture minuscule", () => {
  assert.equal(coinsValides(rectangle(10, 10, 90, 140), 100, 150), true);
  assert.equal(coinsValides(rectangle(10, 10, 300, 140), 100, 150), false);
  assert.equal(coinsValides(rectangle(10, 10, 15, 140), 100, 150), false);
});

test("redresser : recadre un rectangle droit en gardant ses proportions et ses pixels", () => {
  // Image 4×4 à un canal : la moitié droite blanche ; on garde la moitié droite.
  const data = new Uint8Array(16).map((_, i) => (i % 4 >= 2 ? 255 : 0));
  const r = redresser({ data, width: 4, height: 4, channels: 1 }, rectangle(2, 0, 4, 4), 4);
  assert.equal(r.width, 2);
  assert.equal(r.height, 4);
  assert.ok([...r.data].every((v) => v === 255));
});

test("etirerContraste : une image terne s'étale du noir au blanc, l'opacité ne bouge pas", () => {
  // 100 pixels RGBA gris de 100 à 199, opacité 128.
  const data = new Uint8Array(400);
  for (let i = 0; i < 100; i++) data.set([100 + i, 100 + i, 100 + i, 128], i * 4);
  const r = etirerContraste({ data, width: 10, height: 10, channels: 4 });
  assert.equal(r.data[0], 0);
  assert.equal(r.data[99 * 4], 255);
  assert.equal(r.data[3], 128);
});

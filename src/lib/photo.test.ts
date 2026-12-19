import { test } from "node:test";
import assert from "node:assert/strict";
import { cheminPhoto, vignette } from "./photo.ts";

test("cheminPhoto : le chemin d'une photo de l'espace « couvertures », rien pour une image de catalogue", () => {
  assert.equal(cheminPhoto("https://abc.supabase.co/storage/v1/object/public/couvertures/u-1/f-2.jpg"), "u-1/f-2.jpg");
  assert.equal(cheminPhoto("https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=978&couverture=1"), null);
  assert.equal(cheminPhoto(null), null);
});

test("vignette (DEC-36) : Open Library en taille moyenne, Inventaire en 200 × 300, le reste tel quel", () => {
  assert.equal(vignette("https://covers.openlibrary.org/b/id/15253453-L.jpg"), "https://covers.openlibrary.org/b/id/15253453-M.jpg");
  assert.equal(vignette("https://covers.openlibrary.org/b/isbn/9782253044901-L.jpg?default=false"), "https://covers.openlibrary.org/b/isbn/9782253044901-M.jpg?default=false");
  const inv = "https://inventaire.io/img/entities/5810c38f706ef8767b330eea3c12b3bfdbc1e33d";
  assert.equal(vignette(inv), "https://inventaire.io/img/entities/200x300/5810c38f706ef8767b330eea3c12b3bfdbc1e33d");
  const bnf = "https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=9782413075134&couverture=1";
  assert.equal(vignette(bnf), bnf);
});

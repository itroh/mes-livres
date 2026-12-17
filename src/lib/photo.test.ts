import { test } from "node:test";
import assert from "node:assert/strict";
import { cheminPhoto } from "./photo.ts";

test("cheminPhoto : le chemin d'une photo de l'espace « couvertures », rien pour une image de catalogue", () => {
  assert.equal(cheminPhoto("https://abc.supabase.co/storage/v1/object/public/couvertures/u-1/f-2.jpg"), "u-1/f-2.jpg");
  assert.equal(cheminPhoto("https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=978&couverture=1"), null);
  assert.equal(cheminPhoto(null), null);
});

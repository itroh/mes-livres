import { test } from "node:test";
import assert from "node:assert/strict";
import { nettoyerLecture } from "./couverture.ts";

test("nettoyerLecture garde les champs lus et retire les vides", () => {
  assert.deepEqual(nettoyerLecture({ titre: "  Le   Parfum ", auteur: "Patrick Süskind", editeur: "" }), {
    titre: "Le Parfum",
    auteur: "Patrick Süskind",
  });
});

test("nettoyerLecture ignore ce qui n'est pas une chaîne, et une réponse invalide", () => {
  assert.deepEqual(nettoyerLecture({ titre: 42, auteur: null, editeur: "Gallimard", autre: "x" }), { editeur: "Gallimard" });
  assert.deepEqual(nettoyerLecture(null), {});
  assert.deepEqual(nettoyerLecture("texte"), {});
});

test("nettoyerLecture borne la longueur", () => {
  assert.equal(nettoyerLecture({ titre: "a".repeat(1000) }).titre?.length, 300);
});

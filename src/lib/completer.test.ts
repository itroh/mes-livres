import { test } from "node:test";
import assert from "node:assert/strict";
import { apport, manques, titreDeSerie } from "./completer.ts";

const reine = { isbn: null, auteur: "Alan Bennett", editeur: "Folio", annee: null, couverture: "https://covers.openlibrary.org/b/isbn/9782070419609-L.jpg", sources: { titre: "ia" as const, editeur: "ia" as const, couverture: "openlibrary" as const } };

test("manques (DEC-39) : ce qui manque, dit en une phrase ; rien quand la fiche est complète", () => {
  assert.equal(manques(reine), "Il manque l'année de l'édition et l'ISBN.");
  assert.equal(manques({ ...reine, editeur: "", couverture: null }), "Il manque l'éditeur, l'année de l'édition, l'ISBN et la couverture.");
  assert.equal(manques({ ...reine, isbn: "9782070419609", annee: 2010 }), null);
});

test("apport (DEC-39) : les champs vides sont remplis avec leur source, ce qui est là est gardé et l'écart dit", () => {
  const a = apport(reine, { titre: "La reine des lectrices", auteur: "Alan Bennett", editeur: "Gallimard", annee: "2010", isbn: "9782070419609", couverture: "https://inventaire.io/img/x" },
    { auteur: "bnf", editeur: "bnf", annee: "bnf", couverture: "inventaire" });
  assert.deepEqual(a.gagnes.map((g) => g.champ), ["annee", "isbn"]);
  assert.deepEqual(a.gardes, [{ champ: "editeur", garde: "Folio", catalogue: "Gallimard" }]);
  // La couverture et l'éditeur déjà là ne bougent pas ; l'année gagnée prend la source du catalogue.
  assert.deepEqual(a.maj, { annee: 2010, isbn: "9782070419609", sources: { titre: "ia", editeur: "ia", couverture: "openlibrary", annee: "bnf" } });
  // Rien de nouveau : rien à enregistrer.
  assert.deepEqual(apport({ ...reine, isbn: "9782070419609", annee: 2010 }, { annee: "2010", isbn: "9782070419609" }, {}).maj, {});
});

test("titreDeSerie (DEC-39) : une série et son numéro, pas un nombre du titre", () => {
  assert.equal(titreDeSerie("Le Cycle des robots 2"), true);
  assert.equal(titreDeSerie("Sœur Marie-Thérèse des Batignolles Tome 5"), true);
  assert.equal(titreDeSerie("Fahrenheit 451"), false);
  assert.equal(titreDeSerie("La Reine des lectrices"), false);
});

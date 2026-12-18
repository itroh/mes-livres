import { test } from "node:test";
import assert from "node:assert/strict";
import { filtrer, nomDeFamille, trier, SANS_FILTRE } from "./liste.ts";

const l = (titre: string, auteur: string | null, ajoute_le: string, lieu: string | null = null, pret_sens: "a" | "par" | null = null, pret_nom: string | null = null) =>
  ({ titre, auteur, ajoute_le, lieu, pret_sens, pret_nom });
const livres = [
  l("L'Étranger", "Albert Camus", "2026-12-01", "Chambre"),
  l("Les Bienveillantes", "Jonathan Littell", "2026-12-03", "Salon", "a", "Camille"),
  l("Jurassic Park", "Michael Crichton", "2026-12-02", null, "par", "Lucie"),
  l("Sans auteur", null, "2026-12-04"),
];
const titres = (ls: { titre: string }[]) => ls.map((x) => x.titre);

test("filtrer : titre ou auteur, sans majuscules ni accents", () => {
  assert.deepEqual(titres(filtrer(livres, "etranger", SANS_FILTRE)), ["L'Étranger"]);
  assert.deepEqual(titres(filtrer(livres, " LITTELL ", SANS_FILTRE)), ["Les Bienveillantes"]);
  assert.deepEqual(titres(filtrer(livres, "Salon", SANS_FILTRE)), []); // le lieu n'est pas cherché
});

test("filtrer : le prêt, la personne et le lieu", () => {
  assert.deepEqual(titres(filtrer(livres, "", { ...SANS_FILTRE, pret: "non" })), ["L'Étranger", "Sans auteur"]);
  assert.deepEqual(titres(filtrer(livres, "", { ...SANS_FILTRE, pret: "par" })), ["Jurassic Park"]);
  assert.deepEqual(titres(filtrer(livres, "", { ...SANS_FILTRE, personne: "Camille" })), ["Les Bienveillantes"]);
  assert.deepEqual(titres(filtrer(livres, "", { pret: "a", personne: "Lucie", lieu: "" })), []);
  assert.deepEqual(titres(filtrer(livres, "", { ...SANS_FILTRE, lieu: "Chambre" })), ["L'Étranger"]);
});

test("trier : par titre, par nom de famille (inconnus à la fin), par date d'ajout", () => {
  assert.equal(nomDeFamille("Jonathan Littell"), "littell");
  assert.deepEqual(titres(trier(livres, "titre")), ["Jurassic Park", "L'Étranger", "Les Bienveillantes", "Sans auteur"]);
  assert.deepEqual(titres(trier(livres, "auteur")), ["L'Étranger", "Jurassic Park", "Les Bienveillantes", "Sans auteur"]);
  assert.deepEqual(titres(trier(livres, "date")), ["Sans auteur", "Les Bienveillantes", "Jurassic Park", "L'Étranger"]);
});

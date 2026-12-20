import { test } from "node:test";
import assert from "node:assert/strict";
import { mesurer, messageDoublon, memeLivre, mesurerModification, lieuEtPret, dejaSaisis } from "./ajout.ts";

test("mesurer (RM-08) : source gardée, champ corrigé, champ manquant rempli, champ vide laissé vide", () => {
  const proposee = { titre: "Le parfum", auteur: "Patrick Süskind", editeur: "", annee: "1995", couverture: "https://x/c.jpg" };
  const sources = { titre: "inventaire", auteur: "inventaire", annee: "inventaire", couverture: "inventaire" } as const;
  const saisie = { titre: "Le parfum", auteur: "Patrick Süskind", editeur: "Fayard", annee: "1986" };
  assert.deepEqual(mesurer(proposee, sources, saisie), {
    sources: { titre: "inventaire", auteur: "inventaire", editeur: "manuel", annee: "manuel", couverture: "inventaire" },
    champs_manquants: ["editeur"],
    champs_corriges: ["annee"],
  });
  // Rien de trouvé : tout est saisi à la main.
  assert.deepEqual(mesurer({}, {}, { titre: "Jurassic park", auteur: "", editeur: "", annee: "" }), {
    sources: { titre: "manuel" },
    champs_manquants: ["titre"],
    champs_corriges: [],
  });
  // Des espaces en trop ne comptent pas comme une correction.
  assert.deepEqual(mesurer({ titre: "Maus" }, { titre: "bnf" }, { titre: " Maus " }).champs_corriges, []);
});

test("messageDoublon (RM-01) : sans majuscules ni accents ; autre édition signalée avec son année", () => {
  const livres = [{ titre: "L'affaire Tournesol", auteur: "Hergé", annee: 1981 }];
  assert.equal(messageDoublon(livres, "Maus", "Art Spiegelman", "1998"), null);
  assert.deepEqual(messageDoublon(livres, "l'affaire tournesol", "HERGE", "1981"), { quoi: "Déjà dans votre bibliothèque", suite: "Vous pouvez l'ajouter quand même." });
  assert.deepEqual(messageDoublon(livres, "L'affaire tournesol", "Hergé", "2013"), {
    quoi: "Édition 1981 déjà présente",
    suite: "Vous pouvez ajouter celle de 2013.",
  });
  assert.deepEqual(messageDoublon(livres, "L'affaire tournesol", "Hergé", ""), { quoi: "Déjà dans votre bibliothèque", suite: "Vous pouvez l'ajouter quand même." });
  // Même auteur, autre titre : pas un doublon.
  assert.equal(messageDoublon(livres, "Tintin au Tibet", "Hergé", "1960"), null);
});

test("memeLivre (RM-01) : « œ » et « oe » s'écrivent pareil (l'IA lit « Sœur », la BnF écrit « Soeur »)", () => {
  assert.ok(memeLivre({ titre: "Sœur Marie-Thérèse des Batignolles", auteur: "Maëster" }, { titre: "Soeur Marie-Thérèse des Batignolles", auteur: "Maester" }));
  assert.ok(memeLivre({ titre: "Cæsar", auteur: null }, { titre: "caesar", auteur: null }));
});

test("memeLivre (RM-01) : même titre et même auteur, sans majuscules ni accents", () => {
  assert.equal(memeLivre({ titre: "Le Parfum", auteur: "Patrick SÜSKIND" }, { titre: "le parfum", auteur: "Patrick Suskind" }), true);
  assert.equal(memeLivre({ titre: "Le Parfum", auteur: "Süskind" }, { titre: "Le Parfum", auteur: null }), false);
});

test("mesurerModification (RM-08, US-08) : champ modifié en « manuel », correction comptée une fois, champ vidé sans source", () => {
  const livre = {
    titre: "Le parfum", auteur: "Patrick Süskind", editeur: "Fayard", annee: 1986,
    sources: { titre: "bnf", auteur: "bnf", editeur: "manuel", annee: "bnf", couverture: "photo" } as const,
    champs_corriges: ["annee"],
  };
  assert.deepEqual(mesurerModification(livre, { titre: "Le Parfum", auteur: "Patrick Süskind", editeur: "", annee: "1985" }), {
    sources: { titre: "manuel", auteur: "bnf", annee: "manuel", couverture: "photo" },
    champs_corriges: ["annee", "titre"],
  });
});

test("lieuEtPret (RM-11, RM-03) : un prêt a toujours un nom, « Non prêté » efface le nom", () => {
  assert.deepEqual(lieuEtPret({ lieu: " Salon ", sens: "a", nom: " Camille " }), { lieu: "Salon", pret_sens: "a", pret_nom: "Camille" });
  assert.deepEqual(lieuEtPret({ lieu: "", sens: "", nom: "Camille" }), { lieu: null, pret_sens: null, pret_nom: null });
  assert.deepEqual(lieuEtPret({ lieu: "", sens: "par", nom: "  " }), { lieu: null, pret_sens: null, pret_nom: null });
});

test("dejaSaisis : sans vide ni doublon, dans l'ordre alphabétique", () => {
  assert.deepEqual(dejaSaisis(["Salon", null, " Chambre", "Salon", "", "Étagère"]), ["Chambre", "Étagère", "Salon"]);
});

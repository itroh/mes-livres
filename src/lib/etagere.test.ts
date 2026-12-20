import { test } from "node:test";
import assert from "node:assert/strict";
import { nettoyerEtagere, ordonner, requetesCatalogue, ressemblance, sansTome, tailleEnvoi, couvrir, editions, imagesEditions, verifierLivre, voisins, requetesSansUnMot, REQUETES_PAR_LIVRE } from "./etagere.ts";

test("tailleEnvoi garde une petite image et réduit une grande sous les limites de Claude", () => {
  assert.deepEqual(tailleEnvoi(1000, 800), [1000, 800]);
  const [l, h] = tailleEnvoi(3000, 4000);
  assert.ok(l < h && h <= 2576 && Math.ceil(l / 28) * Math.ceil(h / 28) <= 4784);
});

test("nettoyerEtagere borne les cadres, remet les coins dans l'ordre et nomme les livres sans titre", () => {
  const livres = nettoyerEtagere({ livres: [{ titre: " Le  Passage ", auteur: "Justin Cronin", editeur: "", cadre: { x1: 50, y1: -5, x2: 10, y2: 900 } }, { titre: "", cadre: {} }] }, 100, 800);
  assert.deepEqual(livres[0], { titre: "Le Passage", auteur: "Justin Cronin", editeur: "", cadre: { x1: 10, y1: 0, x2: 50, y2: 800 } });
  assert.equal(livres[1].titre, "illisible");
  assert.deepEqual(nettoyerEtagere("texte", 10, 10), []);
});

test("ordonner met les livres debout de gauche à droite, puis les livres couchés de haut en bas", () => {
  const b = (x1: number, y1: number, x2: number, y2: number) => ({ cadre: { x1, y1, x2, y2 } });
  const [droite, gauche, coucheBas, coucheHaut] = [b(50, 0, 60, 100), b(10, 0, 20, 100), b(0, 80, 100, 90), b(0, 20, 100, 30)];
  assert.deepEqual(ordonner([droite, coucheBas, gauche, coucheHaut]), [gauche, droite, coucheHaut, coucheBas]);
});

test("ressemblance reconnaît un même titre écrit autrement, pas un autre tome", () => {
  assert.ok(ressemblance("Le Combat ordinaire I", "Le Combat ordinaire 1") > 0.9);
  assert.equal(ressemblance("Le Combat ordinaire II", "Le Combat ordinaire III"), 0);
  assert.ok(ressemblance("L'Origine", "Julius Corentin Acquefacques, prisonnier des rêves : L'Origine") >= 0.5);
  assert.ok(ressemblance("Tintin au Tibet", "Tintin au Congo") < 0.5);
  assert.equal(ressemblance("Oeuvres", "Œuvres"), 1);
});

test("sansTome et requetesCatalogue préparent la recherche à la BnF", () => {
  assert.equal(sansTome("Sœur Marie-Thérèse des Batignolles Tome 5"), "Sœur Marie-Thérèse des Batignolles");
  assert.equal(sansTome("Le retour à la terre 6. Les Métamorphoses"), "Le retour à la terre Les Métamorphoses");
  assert.equal(sansTome("Le Rapport de Brodeck 1/2"), "Le Rapport de Brodeck");
  assert.ok(requetesCatalogue({ titre: "Peter May - L'Île du serment", auteur: "Peter May" }).includes(`bib.title all "L'Île du serment" and bib.author all "May"`));
});

const notice = (titre: string, auteur: string) =>
  `<srw:record><mxc:datafield tag="200" ind1=" " ind2=" "><mxc:subfield code="a">${titre}</mxc:subfield></mxc:datafield>` +
  `<mxc:datafield tag="700" ind1=" " ind2=" "><mxc:subfield code="a">${auteur}</mxc:subfield><mxc:subfield code="4">070</mxc:subfield></mxc:datafield></srw:record>`;
const catalogue = (xml: string) => (async () => new Response(xml)) as unknown as typeof fetch;

test("verifierLivre confirme un livre trouvé, signale un autre auteur, un livre introuvable, une série sans titre et une panne", async () => {
  assert.equal((await verifierLivre({ titre: "Le Passage", auteur: "Justin Cronin" }, catalogue(notice("Le passage", "Cronin")))).etat, "confirme");
  assert.equal((await verifierLivre({ titre: "Un gaffeur sachant gaffer", auteur: "Morris" }, catalogue(notice("Un gaffeur sachant gaffer", "Franquin")))).etat, "auteur");
  assert.equal((await verifierLivre({ titre: "Images de rue" }, catalogue(""))).etat, "introuvable");
  assert.equal((await verifierLivre({ titre: "Tintin n°18", auteur: "Hergé" }, catalogue(notice("Tintin au Tibet", "Hergé")))).etat, "serie");
  // Une notice d'ensemble (année ouverte « 2001- ») ne confirme pas un tome : elle porte l'année et l'éditeur de la série.
  const ensemble = notice("Le cycle des robots", "Asimov").replace("</srw:record>", `<mxc:datafield tag="210" ind1=" " ind2=" "><mxc:subfield code="c">Éd. J'ai lu</mxc:subfield><mxc:subfield code="d">2001-</mxc:subfield></mxc:datafield></srw:record>`);
  assert.equal((await verifierLivre({ titre: "Le Cycle des robots 2", auteur: "Isaac Asimov" }, catalogue(ensemble))).etat, "introuvable");
  assert.equal((await verifierLivre({ titre: "Le Cycle des robots", auteur: "Isaac Asimov" }, catalogue(ensemble))).etat, "confirme");
  const enPanne = (async () => { throw new Error("réseau"); }) as unknown as typeof fetch;
  assert.equal((await verifierLivre({ titre: "Le Passage", auteur: "Justin Cronin" }, enPanne)).etat, "panne");
});

test("couvrir (DEC-38) : trouve l'image d'un livre du catalogue, et s'arrête au plafond de requêtes", async () => {
  // 20 éditions imprimées (leader, position 6 « a »), chacune avec son ISBN, clé de contrôle comprise.
  const isbn = (i: number) => { const d = `9780306400${String(i).padStart(2, "0")}`; const s = [...d].reduce((t, c, k) => t + +c * (k % 2 ? 3 : 1), 0); return d + ((10 - (s % 10)) % 10); };
  const edition = (i: number) => notice("Le passage", "Cronin").replace("<srw:record>",
    `<srw:record><mxc:leader>     nam</mxc:leader><mxc:datafield tag="010" ind1=" " ind2=" "><mxc:subfield code="a">${isbn(i)}</mxc:subfield></mxc:datafield>`);
  const appels: string[] = [];
  const reseau = (image: boolean) => (async (url: string) => {
    appels.push(url);
    if (url.startsWith("https://catalogue.bnf.fr/")) return new Response(Array.from({ length: 20 }, (_, i) => edition(i)).join(""));
    return image ? new Response("", { headers: { "content-type": "image/jpeg" } }) : new Response("", { status: 404 });
  }) as unknown as typeof fetch;

  assert.equal((await couvrir({ titre: "Le Passage", auteur: "Justin Cronin" }, reseau(true)))?.source, "bnf");

  appels.length = 0;
  assert.equal(await couvrir({ titre: "Le Passage", auteur: "Justin Cronin" }, reseau(false)), undefined);
  assert.equal(appels.length, REQUETES_PAR_LIVRE);
});

test("editions (DEC-39) : une ligne par ISBN, l'éditeur de la fiche d'abord, la collection et les pages", async () => {
  const zone = (tag: string, ...sf: [string, string][]) =>
    `<mxc:datafield tag="${tag}" ind1=" " ind2=" ">${sf.map(([c, v]) => `<mxc:subfield code="${c}">${v}</mxc:subfield>`).join("")}</mxc:datafield>`;
  const edition = (isbn: string, editeur: string, collection: string, pages: string) =>
    `<srw:record><mxc:leader>     nam</mxc:leader>${zone("010", ["a", isbn])}${zone("200", ["a", "La reine des lectrices"])}` +
    `${zone("210", ["c", editeur])}${zone("215", ["a", pages])}${zone("225", ["a", collection])}${zone("700", ["a", "Bennett"], ["4", "070"])}</srw:record>`;
  const denoel = edition("978-2-207-26012-8", "Denoël", "&amp; d'ailleurs", "1 vol. (173 p.)");
  const folio = edition("978-2-07-041960-9", "Gallimard", "Folio", "1 vol. (121 p.)");
  const reseau = (async (url: string) =>
    url.startsWith("https://catalogue.bnf.fr/") ? new Response(denoel + folio + folio) : new Response("", { status: 404 })) as unknown as typeof fetch;

  const e = await editions({ titre: "La Reine des lectrices", auteur: "Alan Bennett", editeur: "Folio" }, reseau);
  assert.deepEqual(e?.map((x) => [x.isbn, x.collection, x.pages, x.memeEditeur]), [
    ["9782070419609", "Folio", 121, true],
    ["9782207260128", "& d'ailleurs", 173, false],
  ]);
  const enPanne = (async () => { throw new Error("réseau"); }) as unknown as typeof fetch;
  assert.equal(await editions({ titre: "La Reine des lectrices" }, enPanne), null);
});

test("editions (DEC-39) : avec un numéro lu, une requête garde la série et le numéro (« Gaston 7 »)", async () => {
  const requetes: string[] = [];
  const espion = (async (url: string) => { requetes.push(decodeURIComponent(url)); return new Response(""); }) as unknown as typeof fetch;
  await editions({ titre: "Gaston Tome 7", auteur: "André Franquin" }, espion);
  assert.ok(requetes.some((u) => u.includes(`bib.title all "Gaston 7" and bib.author all "Franquin"`)));
  requetes.length = 0;
  await editions({ titre: "La Reine des lectrices", auteur: "Alan Bennett" }, espion);
  assert.ok(requetes.every((u) => !/all "[^"]* \d+"/.test(u)));
});

test("imagesEditions (DEC-39) : l'image de chaque ISBN, dans l'ordre, null sans image", async () => {
  const reseau = (async (url: string) =>
    url.includes("9782070419609") && url.startsWith("https://openapi.bnf.fr/")
      ? new Response("", { headers: { "content-type": "image/jpeg" } })
      : new Response("", { status: 404 })) as unknown as typeof fetch;
  const images = await imagesEditions([{ isbn: "9782207260128" }, { isbn: "9782070419609" }], reseau);
  assert.deepEqual(images.map((i) => i?.source ?? null), [null, "bnf"]);
});

test("voisins et requetesSansUnMot : un mot mal lu sur la tranche", () => {
  assert.ok(voisins("tuileuse", "tueuse"));
  assert.ok(voisins("pousssins", "poussins"));
  assert.ok(!voisins("congo", "tibet"));
  assert.ok(!voisins("rouge", "rose"));
  assert.ok(!voisins("lune", "lyne")); // moins de 5 lettres : pas de tolérance
  assert.deepEqual(requetesSansUnMot({ titre: "Yakari et la tuileuse des mers", auteur: "Derib + Job" }, 2), [
    `bib.title all "Yakari et la des mers" and bib.author all "Derib"`,
    `bib.title all "et la tuileuse des mers" and bib.author all "Derib"`,
  ]);
  assert.deepEqual(requetesSansUnMot({ titre: "Gaston 7" }, 4), []);
});

test("verifierLivre : le créateur de la série compte comme auteur, et un mot mal lu se rattrape", async () => {
  const schtroumpfs = `<srw:record><mxc:datafield tag="200" ind1=" " ind2=" "><mxc:subfield code="a">Les Schtroumpfs et la tempête blanche</mxc:subfield></mxc:datafield>` +
    `<mxc:datafield tag="700" ind1=" " ind2=" "><mxc:subfield code="a">Jost</mxc:subfield><mxc:subfield code="4">070</mxc:subfield></mxc:datafield>` +
    `<mxc:datafield tag="702" ind1=" " ind2=" "><mxc:subfield code="a">Peyo</mxc:subfield><mxc:subfield code="4">100</mxc:subfield></mxc:datafield></srw:record>`;
  assert.equal((await verifierLivre({ titre: "Les Schtroumpfs et la tempête blanche", auteur: "Peyo" }, catalogue(schtroumpfs))).etat, "confirme");
  // Le catalogue ne trouve rien avec le mot mal lu, et trouve le livre sans lui.
  const parRequete = (async (url: string) => new Response(decodeURIComponent(url).includes("tuileuse") ? "" : notice("Yakari et la tueuse des mers", "Derib"))) as unknown as typeof fetch;
  const v = await verifierLivre({ titre: "Yakari et la tuileuse des mers", auteur: "Derib" }, parRequete);
  assert.equal(v.etat, "confirme");
  assert.equal(v.notice?.titre, "Yakari et la tueuse des mers");
  // Sans un mot, un autre livre plus court (« Maillot jaune ») ne confirme pas le titre lu.
  const autre = (async (url: string) => new Response(decodeURIComponent(url).includes("Ratapoil") ? "" : notice("Maillot jaune", "Ollivier"))) as unknown as typeof fetch;
  assert.equal((await verifierLivre({ titre: "Ratapoil Maillot jaune" }, autre)).etat, "introuvable");
});

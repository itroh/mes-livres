import { test } from "node:test";
import assert from "node:assert/strict";
import { isbn13, lireUnimarc, choisirNotice, cascade, chercherFiche, openLibrary, requeteParTexte, isbnsDesNotices } from "./fiche.ts";

const sf = (c: string, v: string) => `<mxc:subfield code="${c}">${v}</mxc:subfield>`;
const df = (tag: string, ...s: string[]) => `<mxc:datafield tag="${tag}" ind1=" " ind2=" ">${s.join("")}</mxc:datafield>`;
const record = (...zones: string[]) => `<srw:record><srw:recordData>${zones.join("")}</srw:recordData></srw:record>`;

test("isbn13 : ISBN-10 converti, tirets ignorés, clé fausse refusée", () => {
  assert.equal(isbn13("2-213-02710-2"), "9782213027104");
  assert.equal(isbn13("84-8310-161-0"), "9788483101612");
  assert.equal(isbn13("978-2-07-079219-1"), "9782070792191");
  assert.equal(isbn13("979-10-93376-89-9"), "9791093376899");
  assert.equal(isbn13("9782070792192"), null);
  assert.equal(isbn13("2-213-02710-4"), null); // clé de l'EAN recopiée par erreur dans une notice BnF
  assert.equal(isbn13("abc"), null);
});

test("lireUnimarc : titre et sous-titre, auteur et dessinateur sans le traducteur, éditeurs, année", () => {
  const n = lireUnimarc(record(
    df("010", sf("a", "978-2-413-07513-4")),
    df("100", sf("a", "20241126d2024    m  y0frey50      ba")),
    df("200", sf("a", "Champs de bataille"), sf("e", "l&apos;histoire enfouie du remembrement")),
    df("214", sf("c", "&quot;La Revue dessinée&quot;"), sf("c", "Delcourt"), sf("d", "DL 2024")),
    df("700", sf("a", "Léraud"), sf("b", "Inès"), sf("4", "070")),
    df("701", sf("a", "Van Hove"), sf("b", "Pierre"), sf("4", "440")),
    df("702", sf("a", "Suzuki"), sf("b", "Kenzo"), sf("4", "730")),
  ));
  assert.deepEqual(n, {
    titre: "Champs de bataille : l'histoire enfouie du remembrement",
    auteur: "Inès Léraud, Pierre Van Hove",
    editeur: '"La Revue dessinée", Delcourt',
    annee: "2024",
  });
});

test("choisirNotice (DEC-08) : la notice la plus ancienne ; à égalité la première ; sans année en dernier", () => {
  const notice = (an: string, titre: string) => record(df("100", sf("a", an ? `20010329d${an}` : "")), df("200", sf("a", titre)));
  // Le Parfum : la BnF renvoie le tirage de 2000 avant l'édition de 1986.
  assert.equal(choisirNotice(notice("2000", "Le parfum") + notice("1986", "Le Parfum"))?.annee, "1986");
  assert.equal(choisirNotice(notice("1986", "A") + notice("1986", "B"))?.titre, "A");
  assert.equal(choisirNotice(notice("", "Sans année") + notice("2010", "Datée"))?.titre, "Datée");
  assert.equal(choisirNotice("<srw:numberOfRecords>0</srw:numberOfRecords>"), null);
});

test("lireUnimarc : une date incertaine (« 19uu ») cède la place à l'année de l'éditeur", () => {
  const n = lireUnimarc(record(df("100", sf("a", "20010329d19uu    m  y0frey50      ba")), df("210", sf("d", "1954"))));
  assert.equal(n.annee, "1954");
});

test("cascade : chaque champ de la première source qui le donne, avec sa source ; complet seulement sans erreur", () => {
  const f = cascade([
    ["bnf", { notice: { titre: "Le Parfum", auteur: "Patrick Süskind", editeur: "Fayard", annee: "1986", couverture: "" } }],
    ["inventaire", { notice: { titre: "Le parfum", annee: "1995", couverture: "https://inventaire.io/img/x" } }],
    ["openlibrary", { notice: null, erreur: "délai dépassé" }],
  ]);
  assert.equal(f.trouve, true);
  assert.deepEqual(f.fiche, { titre: "Le Parfum", auteur: "Patrick Süskind", editeur: "Fayard", annee: "1986", couverture: "https://inventaire.io/img/x" });
  assert.deepEqual(f.sources, { titre: "bnf", auteur: "bnf", editeur: "bnf", annee: "bnf", couverture: "inventaire" });
  assert.equal(f.complet, false);
  const rien = cascade([["bnf", { notice: null }], ["inventaire", { notice: null }]]);
  assert.deepEqual([rien.trouve, rien.complet, rien.fiche], [false, true, {}]);
});

test("openLibrary : lit la réponse, et une panne devient une erreur, pas un « introuvable »", async () => {
  const ok = (async () => Response.json({ "ISBN:9780141354965": { title: "Watership Down", authors: [{ name: "Richard Adams" }], publish_date: "2014" } })) as typeof fetch;
  assert.deepEqual((await openLibrary("9780141354965", ok)).notice, { titre: "Watership Down", auteur: "Richard Adams", editeur: "", annee: "2014", couverture: "" });
  const panne = (async () => new Response("", { status: 503 })) as typeof fetch;
  const r = await openLibrary("9780141354965", panne);
  assert.equal(r.notice, null);
  assert.match(r.erreur ?? "", /503/);
});

test("requeteParTexte (DEC-13) : titre sans sous-titre, nom du premier auteur, éditeur cherché partout", () => {
  assert.equal(
    requeteParTexte({ titre: "Toxic Data : Comment les réseaux", auteur: "David Chavalarias, Autre Nom", editeur: "Champs actuel" }),
    'bib.title all "Toxic Data" and bib.author all "Chavalarias" and bib.anywhere all "Champs actuel"',
  );
  assert.equal(requeteParTexte({ titre: 'J\'aurais "adoré"...', auteur: "" }), 'bib.title all "J\'aurais adoré"');
  assert.equal(requeteParTexte({ auteur: "Zweig" }), null);
});

test("isbnsDesNotices : dans l'ordre, en 13 chiffres, sans les clés fausses", () => {
  const xml = record(df("010", sf("a", "2-07-036004-0"))) + record(df("010", sf("a", "2-213-02710-4"))) + record(df("010", sf("a", "978-2-7578-3204-2")));
  assert.deepEqual(isbnsDesNotices(xml), ["9782070360048", "9782757832042"]);
});

test("chercherFiche : n'attend pas les sources suivantes quand les précédentes remplissent tous les champs", async () => {
  const notice = record(
    df("100", sf("a", "20010329d1986")),
    df("200", sf("a", "Le Parfum")),
    df("210", sf("c", "Fayard")),
    df("700", sf("a", "Süskind"), sf("b", "Patrick"), sf("4", "070")),
  );
  const jamais = new Promise<Response>(() => {}); // une source qui ne répond pas
  const faux = (couverture: boolean, inventaireRepond: boolean) =>
    (async (url: string) => {
      if (url.includes("catalogue.bnf.fr")) return new Response(notice);
      if (url.includes("openapi.bnf.fr")) return couverture ? new Response("", { headers: { "content-type": "image/jpeg" } }) : new Response("", { status: 500 });
      if (url.includes("inventaire.io") && inventaireRepond) {
        const entite = { claims: { "wdt:P1476": ["Le parfum"] }, image: { url: "/img/p" } };
        return Response.json({ entities: url.includes("isbn") ? { e: entite } : {} });
      }
      return jamais;
    }) as typeof fetch;

  const seule = await chercherFiche("9782213016788", faux(true, false));
  assert.deepEqual(seule.sources, { titre: "bnf", auteur: "bnf", editeur: "bnf", annee: "bnf", couverture: "bnf" });
  assert.equal(seule.complet, true);
  assert.deepEqual(Object.keys(seule.durees), ["bnf"]);

  // Sans couverture à la BnF : on attend Inventaire, qui la donne, mais pas Open Library.
  const deux = await chercherFiche("9782213016788", faux(false, true));
  assert.equal(deux.sources.couverture, "inventaire");
  assert.equal(deux.fiche.titre, "Le Parfum");
});

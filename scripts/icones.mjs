// Fabrique les icônes de l'appli à partir de public/icone.svg : node scripts/icones.mjs
import sharp from "sharp";

const tailles = { "icone-192.png": 192, "icone-512.png": 512, "apple-touch-icon.png": 180 };
for (const [nom, taille] of Object.entries(tailles)) {
  await sharp("public/icone.svg").resize(taille, taille).png().toFile(`public/${nom}`);
  console.log(`public/${nom}`, taille);
}

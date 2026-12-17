import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const paquet = (nom: string) => JSON.parse(readFileSync(new URL(`../../node_modules/${nom}/package.json`, import.meta.url), "utf8"));

// Le .wasm vient de zxing-wasm (Scanner.svelte) : il doit être la version qu'attend barcode-detector, sinon la lecture casse.
test("zxing-wasm est à la version qu'attend barcode-detector (DEC-10)", () => {
  assert.equal(paquet("zxing-wasm").version, paquet("barcode-detector").dependencies["zxing-wasm"]);
});

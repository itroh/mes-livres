import { test } from "node:test";
import assert from "node:assert/strict";
import { messageErreur } from "./erreurs.ts";

test("un code connu donne son message, un code inconnu ou absent le message générique", () => {
  assert.match(messageErreur("invalid_credentials"), /mot de passe ne correspond pas/);
  assert.match(messageErreur("code_inconnu"), /erreur inattendue/);
  assert.match(messageErreur(undefined), /erreur inattendue/);
});

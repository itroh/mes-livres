#!/usr/bin/env bash
# Hook Stop : quand du code a bougé et aucun fichier de doc, demande à l'agent
# de relire le contrat de maintenance d'AGENTS.md. Une fois par session au plus.

entree=$(cat)

# Claude reprend déjà la main à cause de ce hook : ne pas boucler.
case "$entree" in *'"stop_hook_active":true'*|*'"stop_hook_active": true'*) exit 0 ;; esac

gitdir=$(git rev-parse --absolute-git-dir 2>/dev/null) || exit 0
cd "$(git rev-parse --show-toplevel)" || exit 0

code_touche=non
while IFS= read -r ligne; do
  fichier=${ligne:3}
  case "$fichier" in
    docs/*) exit 0 ;;                                          # la doc rangée dans docs/ : la doc suit déjà
    *.md) case "$fichier" in */*) ;; *) exit 0 ;; esac ;;       # un .md à la racine : idem
    .claude/*|.codex/*) ;;                                     # ni code ni doc
    *) code_touche=oui ;;
  esac
done < <(git status --porcelain)
[ "$code_touche" = oui ] || exit 0

session=$(printf '%s' "$entree" | grep -o '"session_id" *: *"[^"]*"' | sed 's/.*"\([^"]*\)"$/\1/')
deja="$gitdir/rappel-doc-${session:-inconnue}"
[ -e "$deja" ] && exit 0
touch "$deja"

echo "Rappel doc : des fichiers de code ont changé, aucun fichier de doc. Vérifie la table « La doc » d'AGENTS.md. S'il n'y a rien à y reporter, conclus sans rien modifier." >&2
exit 2

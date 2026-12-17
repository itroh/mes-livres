# CLAUDE.md

Les consignes communes à tous les agents sont dans AGENTS.md, importé ici :

@AGENTS.md

Ce fichier ne reçoit que ce qui est propre à Claude Code : ses hooks (`.claude/hooks/`) et ses skills.

- **Hook `doc-reminder.sh` :** à la fin d'un tour, si du code a changé sans aucun fichier de doc, il demande de relire la table « La doc » d'AGENTS.md. Une fois par session au plus.
- **Skill `/hallmark` (`.claude/skills/hallmark/`) :** construit une page neuve qui n'a pas l'air générée (`/hallmark <demande>`), ou refait et audite une page existante sur demande (`/hallmark redesign <chemin>`, `/hallmark audit <chemin>`). Il suit `docs/DESIGN.md` quand il existe. Copie de [nutlope/hallmark](https://github.com/nutlope/hallmark) (licence MIT, v2.0.0) ; ses vérifications dans le navigateur demandent Node 18, `puppeteer-core` et Chrome.

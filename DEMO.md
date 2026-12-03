# Déroulé de la démo — UNamur (≈ 30 min)

**Message :** un *harness* (Claude Code) + des **agents spécialisés** + des **workflows** déterministes
+ des **hooks** comme garde-fous = un projet SAP mené de l'idée à l'exécution, avec l'humain aux
points de décision.

## Ce qui est préparé dans le repo

| Brique | Où | Rôle dans la démo |
|---|---|---|
| Mémoire projet | `CLAUDE.md` | stack figée, contrat de noms, propriété des dossiers, définition de « done » |
| Input client | `docs/00-brief.md`, `docs/01-workshop-notes.md` | l'idée brute + un workshop avec une **contradiction volontaire** (110 %) |
| Agents | `.claude/agents/` | `spec-analyst` (Opus + skills d'analyse), `integration-mock-dev`, `cap-backend-dev`, `fiori-ui-dev`, `test-engineer` (skill test-script), `e2e-tester` (Playwright), `code-reviewer` (Opus, lecture seule) |
| Workflows | `.claude/workflows/` | `staffing-spec` (analyse → panel de 3 relecteurs → révision), `staffing-build` (4 agents en parallèle → tests → boucle de correction → revue), `staffing-verify` (attaque + revue → e2e navigateur), `staffing-change` (change request → delta de spec → seuls les agents impactés → régression) |
| Hooks | `.claude/settings.json` (modèle versionné : `.claude/settings.example.json`) + `.claude/hooks/` | voir ci-dessous |
| Skills projet | `.claude/skills/` | `cap-mock-external` (comment simuler SF/S4 en CAP — prototypé et vérifié), `run-staffing-app` |
| Skills d'analyse | plugin d'analyse fonctionnelle SAP | gather-requirements, new-spec, spec-readiness, log-decision, test-script, change-request |
| MCP | `.mcp.json` (modèle versionné : `.mcp.example.json`) | `cap` (@cap-js/mcp-server), `ui5` (@ui5/mcp-server), `fiori` (@sap-ux/fiori-mcp-server), `playwright` |
| Plugins | `.claude/settings.json` | session-report (bilan tokens/agents en fin de démo), hookify, commit-commands, typescript-lsp |

### Les hooks (à montrer à l'écran)

| Hook | Événement | Ce qu'il démontre |
|---|---|---|
| `session-context` | SessionStart | Claude sait d'emblée où en est le projet (phase, spec, tests) |
| `spec-gate` | PreToolUse Edit/Write | **aucun code avant une spec validée** ; le brief client est en lecture seule |
| `guard-bash` | PreToolUse Bash | pas de `git push`, pas de déploiement, pas de nouvelle dépendance npm |
| `validate-on-edit` | PostToolUse Edit/Write | chaque `.cds` est compilé, chaque `.js` vérifié, chaque CSV contrôlé — l'agent corrige tout de suite |
| `quality-gate` | Stop | Claude **ne peut pas dire « fini »** tant que `npm test` est rouge |
| `timeline` | Pre/Subagent/Stop | journal live `.claude/logs/timeline.md` : qui (quel agent) fait quoi, quel MCP, quel skill |

## Avant la présentation (la veille)

1. `npm install` (déjà fait). Sur un clone frais, `.mcp.json` et `.claude/settings.json` ne sont pas
   versionnés : copier les modèles (sinon ni MCP, ni hooks, ni permissions ne sont actifs) :
   ```powershell
   Copy-Item .mcp.example.json .mcp.json; Copy-Item .claude/settings.example.json .claude/settings.json
   ```
   Puis ouvrir Claude Code dans ce dossier, **approuver les 4 serveurs MCP**
   et vérifier avec `/mcp` qu'ils sont *connected* (le premier `npx` télécharge les paquets : à faire avant !).
2. Vérifier que les skills d'analyse apparaissent (`/` puis taper `gather-requirements`).
3. **Répétition générale** avec la variante tout-en-un de `PROMPT.md`, puis tout remettre à zéro :
   ```powershell
   git stash -u; git stash drop
   ```
   (ou supprimer `docs/specs/*`, `db/*`, `srv/*`, `app/*`, `test/*`, `.claude/logs/*`)
4. Garder la répétition réussie sur une branche `rehearsal` : c'est le **plan B** si le Wi-Fi ou l'API lâche
   (`git switch rehearsal` → `npx cds watch` → montrer l'app).
5. Ouvrir à côté : `.claude/logs/timeline.md` (aperçu live) et le panneau *Workflows*.

## Pendant la présentation

| Min | Étape | À montrer |
|---|---|---|
| 0–3 | Le problème + le repo vide | `CLAUDE.md`, les agents, les hooks — « le harness, c'est la structure autour du modèle » |
| 3–5 | **Hook spec-gate en action** | demander « crée le schéma CDS » → refus du hook : *spec first* |
| 5–13 | Phase 1 — `staffing-spec` | Le plugin d'analyse produit REQ/AC, la contradiction 110 % est **remontée**, pas tranchée ; 3 relecteurs en parallèle |
| 13–14 | **Point de contrôle humain** | relire la spec, valider, décision loggée |
| 14–24 | Phase 2 — `staffing-build` | 4 agents en parallèle, `validate-on-edit` qui rattrape une erreur CDS, boucle de tests |
| 24–29 | Phase 3 — app live + e2e Playwright | parcours staffing manager, erreurs de sur-allocation et de budget |
| 29–30 | Bilan | `timeline.md` + `/session-report` : combien d'agents, de tokens, de minutes |

Phase 4 (vidéo) : change request « ligne du temps » via `staffing-change` → démontre la gouvernance
après signature : le plugin d'analyse cite la baseline, la spec est versionnée, seuls `fiori-ui-dev` (et `test-engineer`) travaillent.

**Pas de connexion** : en `cds watch`, l'authentification est `dummy` (préconfigurée dans
`package.json`), l'app s'ouvre directement. Les tests gardent les utilisateurs fictifs (`[test]`).

## En cas de pépin

| Symptôme | Action |
|---|---|
| Un serveur MCP ne démarre pas | les agents savent travailler sans (ils ont `npx cds` et les skills) — continuer |
| Le spec-gate bloque une répétition | `$env:DEMO_SKIP_SPEC_GATE = "1"` avant de lancer `claude` |
| Le quality-gate boucle | `$env:DEMO_SKIP_QUALITY_GATE = "1"` |
| Port 4004 occupé | `npx cds watch --port 4005` |
| Le workflow nommé n'est pas trouvé | « Lance le workflow à partir du fichier `.claude/workflows/staffing-build.js` » (scriptPath) |
| Plus de temps | `git switch rehearsal` |

# 7. Reproduire la démo

[← Chapitre précédent](06-avantages-limites.md) · [Sommaire](../../README.md) · [Chapitre suivant →](08-glossaire.md)

## 7.1 Juste lancer l'application

Prérequis : Node.js 20 ou plus récent.

```powershell
npm install
npx cds watch
```

- Application : http://localhost:4004/staffing/webapp/index.html → tuile *Staffing*
- Vue transversale : http://localhost:4004/timeline/webapp/index.html
- API : http://localhost:4004/odata/v4/staffing/Projects

```powershell
npm test
```

À essayer dans l'app : ouvrir *P-1001.01* → section *Timeline* ; *Modifier* → ajouter une
affectation pour `E004` à 100 % (son FTE est de 80 %) → *Sauvegarder* → message d'erreur de
sur-allocation ; sur *P-1005.01*, un coût de 6 000 € dépasse le budget restant de 5 000 €.

## 7.2 Rejouer le développement avec les agents

### Prérequis

- **Claude Code** (CLI ou application desktop) avec un compte qui y donne accès.
- Le **plugin d'analyse fonctionnelle** utilisé est interne et n'est pas publié. Sans lui, l'agent `spec-analyst`
  écrit la spec sans les modèles maison (le flow fonctionne, la spec est moins normée).
- Node.js 20+, git.

### Préparer

1. Partir d'une base **sans application** : supprimer `db/ srv/ app/ test/ docs/specs/` (ou
   partir d'un commit antérieur) en gardant le harness, le brief et `package.json`.

   ```powershell
   Remove-Item -Recurse -Force db, srv, app, test, docs/specs
   ```

2. Copier les modèles de configuration (non versionnés volontairement) :

   ```powershell
   Copy-Item .mcp.example.json .mcp.json; Copy-Item .claude/settings.example.json .claude/settings.json
   ```

3. `npm install` **dans le dossier où la session va tourner**.
4. Ouvrir une **nouvelle** session Claude Code dans ce dossier (pas un worktree), approuver les
   serveurs MCP, vérifier avec `/mcp` qu'ils sont connectés. Le message de démarrage doit afficher
   « Spec: missing » et **aucune** alerte `node_modules`.

### Lancer

Les prompts sont dans [PROMPT.md](../../PROMPT.md). Version courte :

```text
Lis docs/00-brief.md et docs/01-workshop-notes.md. Lance le workflow staffing-spec avec
args {"autoApprove": true}, puis staffing-build, puis staffing-verify.
Résume chaque phase en 3 lignes et termine par le tableau de traçabilité.
```

Puis la phase 4 :

```text
Claire revient : « je veux voir une ligne du temps : qui est staffé quand sur chaque projet ».
Lance le workflow staffing-change avec cette demande.
```

Compter environ 40 à 60 minutes d'exécution et ~2 millions de tokens.

### Suivre

- Panneau *Workflows* (ou commande `/workflows`) : progression des agents.
- `.claude/logs/timeline.md` : journal des agents, skills, MCP et blocages de hooks.
- `docs/specs/` se remplit en phase 1.

## 7.3 Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| Alerte « node_modules missing » au démarrage | Session dans un worktree neuf | `npm install` ou ouvrir la session dans le dépôt principal |
| Les outils `mcp__cap__…` n'existent pas | Session démarrée avant `.mcp.json`, ou serveurs non approuvés | Nouvelle session, `/mcp` |
| « No credentials configured for SFEmployeeService » en test | `cds.test` sans `--with-mocks` | voir skill `cap-mock-external` |
| « Le composant SAP UI5 n'a pas pu être chargé » | 401 : la config d'auth a été modifiée | restaurer `"[development]": { "auth": { "kind": "dummy" } }` dans `package.json` |
| Données inattendues (WBS-1001…) | Un autre `cds watch` publie ses mocks dans `~/.cds/services` | `features.mocked_bindings: false` (déjà présent) ; arrêter les serveurs orphelins |
| Port 4004 occupé | Ancien `cds watch` toujours actif | `npx cds watch --port 4005`, ou arrêter le processus `node` |
| Le hook bloque une répétition | Normal : spec non validée | `$env:DEMO_SKIP_SPEC_GATE = "1"` avant de lancer `claude` |
| Le quality gate empêche de finir | Des tests sont rouges | Les corriger ; en dernier recours `$env:DEMO_SKIP_QUALITY_GATE = "1"` |
| Un fragment UI modifié ne change pas à l'écran | Cache UI5 dans IndexedDB (`ui5-cachemanager-db`) | Vider le stockage du site ou profil navigateur neuf |

## 7.4 Pour aller plus loin (exercices)

1. Ajouter la règle des 110 % sur moins de deux semaines comme change request, et observer ce que
   le plugin d'analyse répond (la décision q1 est ouverte).
2. Écrire un hook qui refuse tout fichier JavaScript de plus de 300 lignes.
3. Ajouter un agent « accessibilité » au workflow de vérification.
4. Remplacer le mock S/4HANA par un appel au *SAP API Business Hub sandbox* et vérifier
   qu'aucune ligne de `srv/staffing-service.js` ne change.
5. Comparer : relancer la phase 2 avec un seul agent généraliste au lieu de quatre spécialistes.
   Durée ? Qualité ? Conflits ?

[← Chapitre précédent](06-avantages-limites.md) · [Sommaire](../../README.md) · [Chapitre suivant →](08-glossaire.md)

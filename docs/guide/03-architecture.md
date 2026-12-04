# 3. Architecture du dépôt

[← Chapitre précédent](02-concepts.md) · [Sommaire](../../README.md) · [Chapitre suivant →](04-le-flow.md)

Le dépôt contient deux choses bien distinctes : **le harness** (ce qui fait travailler les agents)
et **l'application** (ce que les agents ont produit).

```
.
├── CLAUDE.md                 mémoire projet (stack, contrat, propriété des dossiers, règles)
├── PROMPT.md / DEMO.md       prompts et déroulé de la présentation
├── .claude/                  ── LE HARNESS ──
│   ├── agents/               7 sous-agents spécialisés
│   ├── workflows/            4 orchestrations déterministes
│   ├── hooks/                6 scripts de garde-fous (Node.js)
│   ├── skills/               2 modes d'emploi propres au projet
│   └── settings.example.json permissions, hooks, plugins, serveurs MCP activés
├── .mcp.example.json         serveurs MCP (cap, ui5, fiori, playwright)
├── docs/
│   ├── 00-brief.md           ── ENTRÉE CLIENT (lecture seule) ──
│   ├── 01-workshop-notes.md
│   ├── specs/                ── PRODUIT PAR LES AGENTS ── exigences, spec, décisions, tests, CR
│   └── guide/                cette documentation
├── db/  srv/  app/  test/    ── L'APPLICATION ──
└── package.json              dépendances + config CAP (mocks, auth)
```

## 3.1 Le harness

### Les 7 agents ([`.claude/agents/`](../../.claude/agents/))

| Agent | Modèle | Rôle | Écrit dans | Outils notables |
|---|---|---|---|---|
| `spec-analyst` | Opus | Consultant fonctionnel : exigences, spec, décisions, change requests | `docs/specs/` | skills d'analyse |
| `integration-mock-dev` | Sonnet | Simule SuccessFactors et S/4HANA | `srv/external/`, CSV de mock | MCP `cap` |
| `cap-backend-dev` | Sonnet | Modèle de données, service, règles métier | `db/`, `srv/staffing-service.*` | MCP `cap` |
| `fiori-ui-dev` | Sonnet | Application Fiori elements + timeline | `app/` | MCP `fiori`, `ui5` |
| `test-engineer` | Sonnet | Cas de test (skill `test-script`) → tests Jest, triage des échecs | `test/`, `test-cases.md` | skill `test-script` |
| `e2e-tester` | Sonnet | Parcours utilisateur dans un vrai navigateur | rien (lecture seule) | navigateur intégré / Playwright |
| `code-reviewer` | Opus | Revue : traçabilité REQ → code → test, bonnes pratiques | rien (lecture seule) | Read, Grep, Bash |

Trois choix de conception à remarquer :

1. **Modèles différents selon la tâche.** L'analyse et la revue (raisonnement, peu de code) sur le
   modèle le plus puissant ; le code (beaucoup d'itérations) sur un modèle plus rapide et moins cher.
2. **Propriété des dossiers.** Chaque agent écrit uniquement dans ses dossiers (tableau dans
   `CLAUDE.md`). C'est ce qui permet de lancer 4 agents en parallèle sans conflit.
3. **Moindre privilège.** Le relecteur et le testeur e2e n'ont pas le droit d'écrire : ils ne
   peuvent pas « corriger en douce » ce qu'ils devraient signaler.

### Le contrat

Pour que des agents travaillant en parallèle produisent des pièces qui s'emboîtent, certains noms
sont **fixés à l'avance** dans `CLAUDE.md` : namespace `unamur.staffing`, services
`SFEmployeeService` / `S4BudgetService` / `StaffingService`, chemin `/odata/v4/staffing`, dossier
`app/staffing`. La spec peut ajouter des champs, jamais renommer. C'est l'équivalent d'une
interface entre équipes humaines.

### Les 4 workflows ([`.claude/workflows/`](../../.claude/workflows/))

| Workflow | Étapes | Agents |
|---|---|---|
| `staffing-spec` | analyse → **panel de 3 relecteurs** (métier, SAP, testabilité) en parallèle → révision → contrôle « prêt à construire » | 5 |
| `staffing-build` | 4 constructeurs en parallèle → tests → **boucle de correction** (max 2 tours, chaque bug renvoyé à l'agent propriétaire) → revue | 6 à 10 |
| `staffing-verify` | **attaquant** (tests qui cherchent à casser les règles) + revue indépendante en parallèle → test e2e navigateur | 3 |
| `staffing-change` | Skill `change-request` (dans le scope ? défaut ? évolution ?) → delta de spec → **seuls les agents impactés** construisent → régression complète → revue du delta | 4 à 6 |

### Les 6 hooks ([`.claude/hooks/`](../../.claude/hooks/))

| Hook | Déclencheur | Effet |
|---|---|---|
| `session-context.mjs` | début de session | Injecte l'état du projet (spec, code, tests, prochaine étape). Alerte si `node_modules` manque. |
| `spec-gate.mjs` | avant écriture de fichier | **Refuse** tout fichier sous `db/ srv/ app/` tant que la spec n'est pas « Ready for build ». Brief client en lecture seule. |
| `guard-bash.mjs` | avant commande shell | **Refuse** `git push`, `git reset --hard`, déploiement, ajout de dépendance npm, suppressions récursives. |
| `validate-on-edit.mjs` | après écriture de fichier | Compile le `.cds`, vérifie la syntaxe `.js`, parse le `.json`, contrôle les colonnes CSV. Renvoie l'erreur à l'agent. |
| `quality-gate.mjs` | quand l'agent veut s'arrêter | Lance `npm test` si le code a changé ; **interdit de s'arrêter** si c'est rouge. |
| `timeline.mjs` | agents, skills, MCP, fin de tour | Journal lisible `.claude/logs/timeline.md` : qui a fait quoi, quand. |

### Les skills projet ([`.claude/skills/`](../../.claude/skills/))

- `cap-mock-external` : la recette exacte (vérifiée) pour modéliser SuccessFactors et S/4HANA en
  services externes CAP simulés, les consommer, et les tester.
- `run-staffing-app` : démarrer l'app, la vérifier, les pièges connus.

## 3.2 L'application

### Vue d'ensemble

```
 Navigateur ── Fiori elements (app/staffing, app/timeline)
                     │ OData V4
              StaffingService  /odata/v4/staffing     (srv/staffing-service.cds + .js)
               │           │              │
     Projects, Assignments  Employees     WBSBudgets
     (base SQLite)          │              │
                     cds.connect.to   cds.connect.to
                     SFEmployeeService S4BudgetService   (srv/external/*.cds)
                     = mock CSV         = mock CSV       (db/data/*.csv)
```

### Simuler SAP sans tricher

SuccessFactors et S/4HANA sont déclarés comme **services externes** (`@cds.external`) et
enregistrés dans `package.json` → `cds.requires`. Sans identifiants, CAP les **simule** dans le
même processus à partir des CSV. Le code métier les appelle via `cds.connect.to(...)`, jamais en
lisant leurs tables directement.

Conséquence : passer aux vrais systèmes = ajouter des identifiants (une *destination* BTP) dans la
configuration. **Aucune ligne de code métier ne change.**

### Les règles métier (extraits de la spec)

| Règle | Où |
|---|---|
| Champs obligatoires, fin ≥ début, allocation 1–100 | CDS (`@mandatory`, `@assert`) + handler |
| Employé inactif / en congé / licencié non staffable | handler, lecture SuccessFactors |
| Allocation cumulée ≤ FTE de l'employé, jour par jour, tous projets | handler |
| Coût planifié = jours ouvrés × tarif × allocation | handler |
| Somme des coûts ≤ budget restant du WBS | handler, lecture S/4HANA |
| Draft → Confirmed / Rejected, lignes confirmées non modifiables | actions `confirm` / `reject` + contrôles |
| Écritures directes interdites hors brouillon | handler (ajouté après une attaque réussie, voir chap. 5) |

Toutes les règles portent un commentaire `// REQ-n` ; tous les tests commencent par `AC-n`. La
matrice de traçabilité est reconstruite par l'agent `code-reviewer`.

### L'interface

- **List Report « Projects »** : budget, consommé, restant, coût planifié avec indicateur
  vert/rouge (rouge = coût planifié > budget restant).
- **Object Page** : en-tête budgétaire, section **Timeline** (un `sap.m.PlanningCalendar` :
  une barre par affectation, colorée par statut — seule extension de code UI autorisée), section
  **Assignments** éditable en mode brouillon, boutons Confirm / Reject.
- **App « Staffing timeline »** : vue transversale de toutes les affectations.

### Configuration notable (`package.json`)

- `cds.requires.SFEmployeeService` / `S4BudgetService` : services externes simulés.
- `auth` : `dummy` en développement (pas de connexion), `mocked` en test (utilisateurs fictifs,
  pour pouvoir tester les rôles).
- `features.mocked_bindings: false` : empêche CAP de se brancher sur un *autre* serveur local qui
  publierait les mêmes services (piège rencontré, voir chapitre 5).

[← Chapitre précédent](02-concepts.md) · [Sommaire](../../README.md) · [Chapitre suivant →](04-le-flow.md)

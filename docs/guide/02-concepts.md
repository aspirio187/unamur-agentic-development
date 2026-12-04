# 2. Les concepts du développement agentique

[← Chapitre précédent](01-contexte.md) · [Sommaire](../../README.md) · [Chapitre suivant →](03-architecture.md)

Ce chapitre explique le vocabulaire utilisé partout ailleurs. Aucun prérequis en IA n'est supposé.

## 2.1 Du modèle de langage à l'agent

**Un modèle de langage (LLM)** — Claude, GPT, Gemini… — est un programme qui, à partir d'un texte,
prédit la suite la plus plausible. Seul, il ne peut rien *faire* : il ne lit pas vos fichiers, ne
lance pas de commande, ne vérifie rien. Il répond.

**Un agent** est un modèle placé dans une **boucle** avec des **outils** :

```
            ┌────────────────────────────────────────────┐
            │  1. le modèle lit la tâche + le contexte    │
            │  2. il décide d'une action (un outil)       │
 tâche ───► │  3. le harness exécute l'outil              │ ───► résultat
            │  4. le résultat revient dans le contexte    │
            │  5. on recommence jusqu'à « terminé »       │
            └────────────────────────────────────────────┘
```

Les outils typiques : lire un fichier, écrire un fichier, chercher dans le code, lancer une
commande shell, ouvrir une page web, appeler une API. C'est la boucle **agir → observer → corriger**
qui fait la différence : un agent qui écrit du code peut le compiler, lire l'erreur et réessayer.

## 2.2 Le harness

Le **harness** (harnais) est le logiciel qui fait tourner cette boucle. Ici : **Claude Code**. Il :

- fournit les outils et exécute les actions ;
- gère les **permissions** (ce que l'agent peut faire sans demander) ;
- charge la **mémoire projet** et les extensions (agents, skills, hooks, MCP, workflows) ;
- gère le contexte (ce que le modèle « voit ») et le résume quand il devient trop long.

Idée centrale de la présentation : **le modèle est le moteur, le harness est la voiture**. La
qualité du résultat dépend autant de la structure autour du modèle que du modèle lui-même.

## 2.3 La mémoire projet : `CLAUDE.md`

Un fichier texte lu automatiquement au début de chaque session et par chaque agent. On y met ce
qui ne doit **jamais** être deviné : le stack imposé, les noms qui font contrat, qui possède quels
dossiers, comment lancer les tests, la définition de « terminé ».

> Leçon apprise (chapitre 5) : y écrire des **interdictions de processus** est contre-productif.
> Le modèle les applique lui-même, parfois trop tôt. Les règles dures vont dans les hooks.

## 2.4 Les sous-agents

Un **sous-agent** est un agent lancé par un autre agent, avec :

- son propre **rôle** (un prompt système : « tu es le développeur backend CAP ») ;
- ses propres **outils** (le relecteur n'a pas le droit d'écrire) ;
- son propre **modèle** (un modèle plus puissant pour l'analyse, plus rapide pour le code) ;
- son propre **contexte**, vierge : il ne voit pas la conversation principale, seulement sa mission.

Avantages : spécialisation, parallélisme, et un contexte propre (le sous-agent ne pollue pas la
conversation principale avec des centaines de lignes de logs). Inconvénient : tout ce qu'il doit
savoir doit être écrit dans sa mission ou dans les fichiers qu'il lit.

Dans ce dépôt, ce sont les fichiers de [`.claude/agents/`](../../.claude/agents/).

## 2.5 Les skills

Un **skill** est un mode d'emploi packagé (un fichier `SKILL.md` + éventuellement des modèles ou
scripts) que l'agent charge quand la tâche s'y prête. Exemple : « comment écrire une spécification
fonctionnelle SAP selon le modèle maison », « comment simuler SuccessFactors en CAP ».

Différence avec `CLAUDE.md` : la mémoire projet est toujours chargée ; un skill n'est chargé
**qu'au besoin**, ce qui économise du contexte.

Ce projet utilise :
- un **plugin d'analyse fonctionnelle SAP** (interne) : `gather-requirements`, `new-spec`, `spec-readiness`,
  `log-decision`, `test-script`, `change-request` — le savoir-faire d'un consultant fonctionnel SAP ;
- deux skills projet : `cap-mock-external` et `run-staffing-app`.

## 2.6 MCP (Model Context Protocol)

**MCP** est un protocole standard pour brancher des outils externes sur un agent : un « port USB »
pour l'IA. Un serveur MCP expose des outils (chercher dans la doc CAP, générer une app Fiori,
piloter un navigateur…), le harness les rend disponibles à l'agent.

Serveurs utilisés ici ([`.mcp.example.json`](../../.mcp.example.json)) :

| Serveur | Paquet | Apporte |
|---|---|---|
| `cap` | `@cap-js/mcp-server` | Recherche dans la doc CAP et dans le modèle compilé |
| `ui5` | `@ui5/mcp-server` | Doc API UI5, linter, validation du manifest |
| `fiori` | `@sap-ux/fiori-mcp-server` | Génération et modification d'apps Fiori elements |
| `playwright` | `@playwright/mcp` | Piloter un vrai navigateur (tests de bout en bout) |

Intérêt : l'agent consulte la **documentation officielle à jour** au lieu de se fier à sa
mémoire d'entraînement, qui peut être ancienne ou fausse.

## 2.7 Les hooks

Un **hook** est un script que le **harness** (pas le modèle) exécute automatiquement à un moment
précis : au démarrage d'une session, avant ou après chaque utilisation d'outil, quand l'agent veut
s'arrêter… Le hook peut **bloquer** l'action, ou renvoyer un message que l'agent doit traiter.

C'est la notion la plus importante pour la fiabilité : un modèle peut ignorer une consigne écrite,
il ne peut pas ignorer un hook. Exemples dans ce projet :

- refuser d'écrire du code tant que la spec n'est pas validée ;
- compiler le modèle CDS après **chaque** modification et renvoyer l'erreur à l'agent ;
- empêcher l'agent de dire « terminé » tant que les tests sont rouges.

## 2.8 Les workflows

Un **workflow** est un script (JavaScript) qui orchestre plusieurs agents de façon
**déterministe** : qui travaille, dans quel ordre, en parallèle ou non, avec quelles boucles.

```js
const [mocks, backend, ui, tests] = await parallel([...4 agents...])  // en même temps
let run = await agent('lance npm test', { agentType: 'test-engineer' })
while (run.appBugs.length && round++ < 2) { /* les agents propriétaires corrigent */ }
```

Pourquoi pas laisser l'agent principal décider ? Parce qu'un script garantit que la revue a bien
lieu, que les tests sont bien relancés, que la boucle s'arrête après 2 tours. Le modèle décide
*comment* faire chaque tâche ; le workflow décide *quelles* tâches et *dans quel ordre*.

## 2.9 Les plugins

Un **plugin** regroupe agents, skills, hooks, serveurs MCP et commandes pour les distribuer d'un
coup (par exemple au sein d'une entreprise). Le plugin d'analyse en est un. On en active quelques autres
dans [`.claude/settings.example.json`](../../.claude/settings.example.json) (`session-report` pour
mesurer la consommation en fin de démo, `hookify`, `commit-commands`).

## 2.10 Résumé visuel

```
                        ┌──────────── Humain ────────────┐
                        │ brief, validation, change req. │
                        └───────────────┬────────────────┘
                                        │ prompt
┌───────────────────────── Harness (Claude Code) ──────────────────────────┐
│  CLAUDE.md (mémoire)        settings.json (permissions + hooks)          │
│                                                                          │
│  Workflow ──► spec-analyst ──► [mocks | backend | UI | tests] ──► revue  │
│                 │ skills d'analyse   │ MCP cap/ui5/fiori     │ Playwright │
│                                                                          │
│  Hooks : spec-gate · guard-bash · validate-on-edit · quality-gate · log  │
└──────────────────────────────────────────────────────────────────────────┘
                                        │
                            code + spec + tests (git)
```

[← Chapitre précédent](01-contexte.md) · [Sommaire](../../README.md) · [Chapitre suivant →](03-architecture.md)

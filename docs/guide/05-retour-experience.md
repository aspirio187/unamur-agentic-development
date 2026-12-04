# 5. Retour d'expérience : ce qui s'est vraiment passé

[← Chapitre précédent](04-le-flow.md) · [Sommaire](../../README.md) · [Chapitre suivant →](06-avantages-limites.md)

Ce chapitre est le plus important. Il raconte la répétition générale du 3 décembre 2026 telle
qu'elle s'est passée, **y compris tout ce qui a raté**. Les démonstrations d'IA montrent
d'habitude la version propre ; ici on montre aussi le reste.

## 5.1 Les chiffres

| Phase | Durée | Agents | Tokens (sous-agents) | Résultat |
|---|---|---|---|---|
| 1. Analyse | 11,5 min | 5 | ~500 000 | 9 REQ, 19 AC, spec « Ready for build » |
| 2. Construction | 10,7 min | 6 | ~550 000 | 21/21 tests verts, « READY FOR DEMO » |
| 3. Vérification | 8,7 min | 3 | ~340 000 | 2 failles, 4 défauts UI |
| Corrections (4 agents) | ~8 min | 4 | ~330 000 | 33/33 tests, UI corrigée |
| 4. Change request | 4,4 min | 6 | ~435 000 | CR-001, 35/35 tests |
| Timeline visuelle | 9,3 min | 1 | ~160 000 | PlanningCalendar |
| **Total** | **~53 min** | **25** | **~2,3 millions** | app complète |

Pour comparaison, le même périmètre (spec + backend + UI + tests + revue) représente
typiquement plusieurs jours de travail humain. Mais ces 53 minutes n'incluent pas les heures de
préparation du harness ni le temps humain de pilotage et de correction du harness (voir 5.3).

## 5.2 Ce que les agents ont attrapé (et qu'un humain pressé aurait raté)

**La contradiction métier.** La cliente veut 110 % sur de courtes périodes, les RH refusent. Le
`spec-analyst` ne l'a pas tranchée en silence : décision ouverte q1, hypothèse « limite stricte »,
décideurs nommés. C'est exactement le comportement attendu d'un bon consultant.

**Les failles de sécurité métier.** Après la phase 2, tout était vert et le relecteur disait
« READY FOR DEMO ». L'**attaquant** de la phase 3 a pourtant trouvé deux vraies failles :

1. Un `DELETE` direct sur une affectation **confirmée** passait (204), sans brouillon, sans contrôle.
2. Un `PATCH` profond sur le projet actif permettait de passer un employé à 100 % alors que son
   FTE est de 80 %, et de modifier une affectation confirmée — toutes les règles contournées.

L'UI Fiori n'expose pas ces chemins, donc une démo « au clic » ne les aurait jamais révélés.
Le hook `quality-gate` a ensuite **empêché de clôturer** tant que ces tests étaient rouges. La
correction a été déléguée à `cap-backend-dev` : 33/33.

> Leçon : des tests écrits par l'agent qui a écrit le code testent ce qu'il a pensé à faire.
> Un agent dont le seul rôle est de casser trouve ce qu'il n'a pas pensé à faire.

**Les défauts d'interface.** Le testeur e2e a trouvé que, sous 1 900 px de large, la colonne
« Daily Rate » (obligatoire) disparaissait : impossible de créer une affectation sur un portable.
Aussi : ligne non rafraîchie après « Confirm », ligne confirmée encore modifiable, en-tête vide
en mode édition. Aucun test d'API ne pouvait les voir.

## 5.3 Ce qui a raté dans le harness (et comment on l'a corrigé)

Chaque problème ci-dessous a été rencontré pour de vrai. C'est la partie la plus instructive.

| # | Symptôme | Cause réelle | Correction |
|---|---|---|---|
| 1 | Les serveurs MCP SAP absents pendant la répétition | La session avait démarré **avant** la création de `.mcp.json` ; les MCP se chargent au démarrage | Toujours démarrer une **nouvelle** session après avoir changé la config |
| 2 | Tests « No credentials configured for SFEmployeeService » | `cds.test` ne simule pas les services externes par défaut | Prototypé avant la démo ; `--with-mocks` documenté dans le skill et l'agent de test |
| 3 | « Le composant SAP UI5 n'a pas pu être chargé » | Le service exige un rôle ; le navigateur n'avait pas de session (401 sur `$metadata`) ; les tests d'API, eux, s'authentifiaient | Auth `dummy` en dev, `mocked` en test (profils CAP) |
| 4 | L'agent UI n'a pas pu lancer le linter UI5 | Permission absente ; l'agent n'a pas le droit d'élargir ses propres permissions (et c'est voulu) | L'humain ajoute la permission |
| 5 | La « ligne du temps » livrée était… une liste triée | Le `spec-analyst` a jugé que Fiori elements n'a pas de Gantt et a **réduit la demande** à ce que l'outil sait faire | Règle explicite dans `CLAUDE.md` + agent : une liste n'est pas une timeline ; extension `PlanningCalendar` autorisée |
| 6 | Phase 0 : Claude refuse d'écrire, le hook ne s'affiche jamais | `CLAUDE.md` disait « pas de code avant la spec » : le modèle a appliqué la règle **lui-même**, avant même d'essayer | Les règles de processus sont retirées du prompt : « les gates sont le travail des hooks » |
| 7 | Le run de tournage a « tout cassé » | L'app desktop a ouvert la session dans un **worktree git** neuf, **sans `node_modules`** : les hooks de validation se sont désactivés en silence, les tests ne pouvaient pas tourner | Le hook de démarrage alerte maintenant si `node_modules` manque ; lancer depuis le dépôt principal |
| 8 | Données S/4 « bizarres » (WBS-1001…) dans l'app pourtant correcte | Un `cds watch` orphelin de la session ratée publiait ses propres mocks dans le registre local `~/.cds/services` ; CAP s'y branchait **au lieu** de simuler localement | `cds.features.mocked_bindings: false` dans `package.json` |
| 9 | Jest comptait 68 tests au lieu de 35 | Il ramassait aussi les tests des worktrees sous `.claude/` | `testPathIgnorePatterns` |
| 10 | Spec de 521 lignes pour un « petit » projet | Les relecteurs ont (à raison) demandé des cas limites, l'analyste a tout intégré | Accepté : la spec est longue mais le build a réussi du premier coup grâce à elle |

Observations transversales :

- **La plupart des échecs ne viennent pas du modèle, mais de l'environnement** : configuration,
  sessions, processus orphelins, dossiers de travail. C'est de l'ingénierie classique.
- **Les échecs silencieux sont les pires.** Un hook qui ne trouve pas ses dépendances et
  « laisse passer » est plus dangereux qu'un hook qui plante. D'où l'alerte ajoutée.
- **Le modèle obéit trop bien.** Les problèmes 5 et 6 sont des cas où l'agent a suivi une
  consigne (ou une contrainte technique) de façon trop littérale ou trop précoce.
- **Les garde-fous ont fonctionné même contre l'assistant qui les a écrits** : pendant la
  préparation, le hook `guard-bash` a bloqué une commande de test de l'assistant parce qu'elle
  contenait le texte « git push ». Et l'assistant s'est vu refuser l'élargissement de ses propres
  permissions et l'arrêt d'un processus appartenant à une autre session.

## 5.4 Ce qu'on referait différemment

1. Prototyper **toutes** les intégrations techniques avant de lancer les agents (on l'a fait pour
   les mocks : ça a évité une panne ; on ne l'a pas fait pour l'auth navigateur : ça a coûté).
2. Mettre un test e2e (navigateur) **dans** la boucle de build, pas seulement après : les tests
   d'API verts ont donné une fausse impression de « terminé ».
3. Viser une spec plus courte (≈12 AC) pour une démo filmée de 30 minutes.
4. Écrire dans `CLAUDE.md` ce qui est **vrai** (stack, contrat, conventions), et dans les hooks ce
   qui est **obligatoire**.

[← Chapitre précédent](04-le-flow.md) · [Sommaire](../../README.md) · [Chapitre suivant →](06-avantages-limites.md)

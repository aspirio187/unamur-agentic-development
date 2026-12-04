# Employee Staffing — démonstration de développement agentique

> Projet de démonstration préparé pour une présentation à l'**Université de Namur (UNamur)**.
> Il montre, sur un cas SAP réaliste, comment un *harness* d'IA (Claude Code), des **agents
> spécialisés**, des **workflows** et des **hooks** peuvent mener un projet logiciel de l'idée
> brute jusqu'à une application qui tourne, testée — et surtout **ce qui coince** en chemin.

![statut](https://img.shields.io/badge/tests-35%20verts-brightgreen) ![stack](https://img.shields.io/badge/stack-SAP%20CAP%20%2B%20Fiori%20elements-blue)

---

## En une minute

**Le problème métier (fictif).** Mosa Consulting staffe ses 150 consultants dans un Excel. Les
employés viennent de *SAP SuccessFactors*, les budgets projets de *SAP S/4HANA*. Personne ne voit
si un consultant est déjà à 100 %, ni si le staffing tient dans le budget.

**Ce que contient ce dépôt.**

1. Une **application qui fonctionne** : SAP CAP (Node.js) + Fiori elements. Liste des projets avec
   budget/consommé/restant/coût planifié (indicateurs vert/rouge), fiche projet avec les affectations,
   contrôles d'allocation et de budget, cycle Draft → Confirmed / Rejected, et une **ligne du temps**
   visuelle des affectations. SuccessFactors et S/4HANA sont **simulés**.
2. Le **harness** qui l'a produite : mémoire projet (`CLAUDE.md`), 7 agents, 4 workflows, 6 hooks,
   des skills et des serveurs MCP — tout est dans [`.claude/`](.claude/).
3. Une **documentation complète** pour comprendre, critiquer et reproduire l'expérience.

**Ce que le projet cherche à démontrer.** Qu'il est possible aujourd'hui de faire du
*développement agentique* sur un vrai stack d'entreprise — **à condition** de construire un cadre
(spécification, contrats, garde-fous automatiques, tests, validation humaine). Sans ce cadre,
le résultat est rapide… et faux. La documentation raconte les deux versions.

---

## Démarrer

```powershell
npm install
npx cds watch
```

Puis ouvrir http://localhost:4004/staffing/webapp/index.html (aucun identifiant demandé en dev).

```powershell
npm test
```

35 tests (critères d'acceptation de la spec + tests « d'attaque »).

Pour **rejouer la démo avec les agents** (le vrai sujet) : voir
[docs/guide/07-reproduire.md](docs/guide/07-reproduire.md).

---

## La documentation (à lire dans l'ordre)

| # | Chapitre | Pour qui / pourquoi |
|---|---|---|
| 1 | [Contexte et objectifs](docs/guide/01-contexte.md) | Pourquoi ce projet, le cas métier, ce qu'on veut prouver |
| 2 | [Les concepts du développement agentique](docs/guide/02-concepts.md) | LLM, agent, harness, outils, sous-agents, skills, MCP, hooks, workflows — expliqués simplement |
| 3 | [Architecture du dépôt](docs/guide/03-architecture.md) | Chaque brique du harness et de l'application, fichier par fichier |
| 4 | [Le flow, phase par phase](docs/guide/04-le-flow.md) | De l'idée au code : analyse, construction, vérification, change request |
| 5 | [Retour d'expérience : ce qui s'est vraiment passé](docs/guide/05-retour-experience.md) | Chiffres, bugs trouvés par les agents, échecs du harness et leurs corrections |
| 6 | [Avantages, limites, risques](docs/guide/06-avantages-limites.md) | Le bilan honnête : coûts, qualité, sécurité, rôle de l'humain |
| 7 | [Reproduire la démo](docs/guide/07-reproduire.md) | Pas à pas, prérequis, dépannage |
| 8 | [Glossaire](docs/guide/08-glossaire.md) | SAP, CAP, Fiori, et le vocabulaire agentique |

Documents produits *par les agents eux-mêmes* (à comparer avec l'entrée client
[`docs/00-brief.md`](docs/00-brief.md) et [`docs/01-workshop-notes.md`](docs/01-workshop-notes.md)) :
[`docs/specs/`](docs/specs/) — exigences, spécification fonctionnelle, journal des décisions,
cas de test, change request CR-001.

Pour le présentateur : [DEMO.md](DEMO.md) (déroulé) et [PROMPT.md](PROMPT.md) (prompts).

---

## Avertissement

Toutes les données (entreprise, personnes, budgets) sont **fictives**. Le projet n'a aucune
prétention de production : pas d'authentification réelle, pas de déploiement, base en mémoire.
Il sert à apprendre — y compris de ses erreurs, documentées au chapitre 5.

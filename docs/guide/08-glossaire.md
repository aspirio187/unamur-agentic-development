# 8. Glossaire

[← Chapitre précédent](07-reproduire.md) · [Sommaire](../../README.md)

## Développement agentique

| Terme | Définition |
|---|---|
| **LLM** | *Large Language Model*. Modèle qui génère du texte (ici Claude Opus et Sonnet). |
| **Agent** | Un LLM dans une boucle « décider → agir avec un outil → observer → recommencer ». |
| **Harness** | Le logiciel qui fait tourner l'agent : outils, permissions, mémoire, extensions. Ici Claude Code. |
| **Outil (tool)** | Action que l'agent peut demander : lire/écrire un fichier, lancer une commande, ouvrir une page. |
| **Contexte** | Tout ce que le modèle « voit » à un instant : instructions, fichiers lus, résultats d'outils. Limité en taille. |
| **Token** | Unité de texte (≈ ¾ de mot) ; sert à mesurer la taille du contexte et le coût. |
| **Sous-agent** | Agent lancé par un autre, avec son rôle, ses outils et son contexte propres. |
| **Skill** | Mode d'emploi packagé, chargé à la demande quand la tâche s'y prête. |
| **MCP** | *Model Context Protocol*. Standard pour brancher des outils externes sur un agent. |
| **Hook** | Script exécuté par le harness à un événement (avant/après un outil, à l'arrêt…) ; peut bloquer. |
| **Workflow** | Script qui orchestre plusieurs agents de façon déterministe (ordre, parallélisme, boucles). |
| **Plugin** | Paquet distribuable d'agents, skills, hooks, MCP et commandes. |
| **`CLAUDE.md`** | Mémoire projet lue automatiquement par chaque session et chaque agent. |
| **Worktree** | Copie de travail git supplémentaire, sur une autre branche, dans un autre dossier. |
| **Quality gate** | Contrôle automatique qui empêche de passer à l'étape suivante si un critère n'est pas rempli. |

## SAP et projet

| Terme | Définition |
|---|---|
| **SAP SuccessFactors** | Suite RH cloud de SAP (fiches employés, organisation, compétences). Simulée ici. |
| **SAP S/4HANA** | ERP de SAP (finance, logistique…). Ici : budgets des projets. Simulé. |
| **WBS / OTP** | *Work Breakdown Structure* / Organigramme Technique de Projet : élément de projet porteur d'un budget dans S/4HANA. |
| **FTE** | *Full Time Equivalent* : 100 % = temps plein, 80 % = 4/5. |
| **SAP CAP** | *Cloud Application Programming Model* : framework SAP pour écrire des services (Node.js ou Java). |
| **CDS** | *Core Data Services* : langage de CAP pour décrire modèles de données, services et annotations. |
| **OData V4** | Protocole REST standardisé utilisé par les applications SAP. |
| **Fiori elements** | Applications SAP générées à partir d'annotations (List Report, Object Page), sans écrire de vues. |
| **UI5 / SAPUI5** | Framework JavaScript d'interface de SAP, sur lequel repose Fiori. |
| **List Report / Object Page** | Les deux écrans types Fiori : la liste filtrable, et la fiche détaillée. |
| **Draft (brouillon)** | Mécanisme Fiori/CAP : on modifie une copie, puis on sauvegarde (activation) ou on rejette. |
| **PlanningCalendar** | Contrôle UI5 de planning (lignes × barres dans le temps) utilisé pour la timeline. |
| **Mock** | Simulation d'un système externe, ici à partir de fichiers CSV. |
| **BTP / destination** | *Business Technology Platform* de SAP ; une destination y décrit la connexion à un système distant. |
| **RICEFW** | Classification SAP des développements : Reports, Interfaces, Conversions, Enhancements, Forms, Workflows. |

## Spécification et qualité

| Terme | Définition |
|---|---|
| **REQ-n** | Exigence numérotée, avec sa source. |
| **AC-n** | Critère d'acceptation (*Given / When / Then*) qui rend une exigence testable. |
| **Traçabilité** | Pouvoir relier chaque exigence au code qui l'implémente et au test qui la prouve. |
| **Baseline** | Version signée de la spec, référence pour juger les demandes ultérieures. |
| **Change request (CR)** | Demande d'évolution après signature ; se distingue d'un défaut (non-conformité à la baseline). |
| **Plugin d'analyse** | Plugin interne de skills d'analyse fonctionnelle SAP (exigences, spec, tests, change requests). |
| **Test e2e** | Test de bout en bout, à travers l'interface réelle, comme un utilisateur. |
| **Test adversarial** | Test écrit pour casser le système (valeurs limites, contournements). |
| **Régression** | Relancer tous les tests pour vérifier qu'une modification n'a rien cassé ailleurs. |

[← Chapitre précédent](07-reproduire.md) · [Sommaire](../../README.md)

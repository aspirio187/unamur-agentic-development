# 1. Contexte et objectifs

[← Sommaire](../../README.md) · [Chapitre suivant →](02-concepts.md)

## 1.1 Pourquoi ce projet

Ce dépôt a été construit pour une présentation à l'Université de Namur sur le **développement
agentique** : une manière de programmer où l'on ne demande plus à une IA de compléter une ligne de
code, mais où l'on confie à des **agents** des tâches entières (analyser un besoin, écrire un
module, tester, relire) pendant que l'humain fixe le cadre et prend les décisions.

On entend beaucoup de promesses à ce sujet (« l'IA va écrire les applications toute seule ») et
beaucoup de scepticisme (« ça produit du code faux »). Les deux sont vrais selon la façon dont on
s'y prend. Le but de ce projet est de **montrer concrètement** :

- ce qu'il faut mettre en place pour que des agents produisent quelque chose d'utilisable ;
- ce que ça donne réellement, chiffres à l'appui ;
- où ça casse, et pourquoi.

## 1.2 Pourquoi un cas SAP

Les démonstrations d'IA utilisent souvent des exemples jouets (une todo-list, un jeu). Ici on a
choisi un contexte d'**entreprise** typique du métier de Flexso (intégrateur SAP) :

- un **besoin métier flou** exprimé par une cliente, avec des contradictions entre personnes ;
- des **systèmes existants** auxquels on n'a pas accès (SuccessFactors pour les RH, S/4HANA pour
  la finance) et qu'il faut simuler proprement ;
- un **stack imposé** (SAP CAP, Fiori elements) avec ses conventions, ses pièges et sa documentation ;
- des exigences de **traçabilité** (chaque règle doit venir d'une exigence et être testée).

C'est exactement le terrain où un modèle de langage livré à lui-même invente des choses. C'est donc
un bon test.

## 1.3 Le cas métier : Employee Staffing

*Client fictif : Mosa Consulting, 150 consultants à Namur et Bruxelles.*

Aujourd'hui le staffing (qui travaille sur quel projet, quand, à quel pourcentage) se fait dans un
Excel partagé. Problèmes :

- on ne voit pas qu'un consultant est déjà occupé à 100 % sur la période ;
- on ne voit pas si le coût du staffing tient dans le budget restant du projet ;
- on ne sait pas qui a validé quoi.

L'application demandée permet à un *staffing manager* de :

1. voir les projets avec leur budget S/4HANA (budget, consommé, restant) ;
2. staffer des employés SuccessFactors sur un projet (rôle, période, % d'allocation, tarif journalier) ;
3. voir le coût planifié ;
4. être **bloqué** en cas de sur-allocation ou de dépassement de budget ;
5. confirmer ou rejeter une affectation ;
6. (ajouté plus tard par *change request*) voir une **ligne du temps** des affectations.

L'entrée « client » brute est dans [`docs/00-brief.md`](../00-brief.md) et
[`docs/01-workshop-notes.md`](../01-workshop-notes.md). Le compte rendu de workshop contient une
**contradiction volontaire** : la Head of Delivery accepte 110 % d'allocation sur de courtes
périodes, les RH refusent. On verra comment les agents la traitent.

## 1.4 Ce que le projet cherche à démontrer

| Thèse | Comment on la teste |
|---|---|
| Un agent peut transformer un besoin flou en spécification exploitable | L'agent `spec-analyst` (avec les skills d'analyse fonctionnelle) écrit exigences, critères d'acceptation, décisions |
| Plusieurs agents peuvent construire en parallèle sans se marcher dessus | 4 agents codent en même temps, chacun dans ses dossiers, sur un contrat commun |
| La qualité peut être contrôlée automatiquement | Hooks (compilation à chaque fichier, tests obligatoires avant de « finir »), agents de test et de revue |
| Les agents peuvent se contredire utilement | Un agent « attaquant » cherche à casser ce que les autres ont construit |
| L'humain reste aux commandes | Points de validation explicites (signature de la spec, change request) |
| Ce n'est pas magique | Le chapitre 5 documente chaque échec réel du harness |

## 1.5 Ce que le projet ne prétend pas

- Ce n'est **pas** une application de production : pas de vraie authentification, pas de base
  persistante, pas de déploiement BTP.
- Ce n'est **pas** une preuve que les développeurs deviennent inutiles. C'est plutôt la preuve
  que leur travail se déplace : vers la spécification, l'architecture, les garde-fous et la revue.
- Les chiffres (durées, tokens) valent pour **ce** projet, ce jour-là, avec **ces** modèles.
  Ils donnent un ordre de grandeur, pas une loi.

[← Sommaire](../../README.md) · [Chapitre suivant →](02-concepts.md)

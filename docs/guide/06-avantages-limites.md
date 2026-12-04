# 6. Avantages, limites, risques

[← Chapitre précédent](05-retour-experience.md) · [Sommaire](../../README.md) · [Chapitre suivant →](07-reproduire.md)

## 6.1 Les avantages constatés

**Vitesse sur le travail structuré.** Spec, modèle de données, service, UI, données de test,
tests, revue : environ une heure d'agents pour un périmètre de plusieurs jours-homme. Le gain est
maximal sur ce qui est répétitif et bien cadré (annotations Fiori, CSV de test, tests à partir de
critères d'acceptation).

**Parallélisme réel.** Quatre agents construisent en même temps des couches différentes. Un humain
seul est séquentiel ; une équipe humaine doit se coordonner. Ici la coordination est portée par le
contrat et la propriété des dossiers.

**Discipline gratuite.** Traçabilité REQ → code → test, messages d'erreur identiques à la spec,
journal des décisions : des choses que les équipes savent faire mais négligent sous pression. Un
agent ne se lasse pas de les faire.

**Perspectives multiples à faible coût.** Trois relecteurs de spec, un attaquant, un relecteur
indépendant : on peut se payer des points de vue contradictoires qu'on n'aurait jamais en
conditions réelles.

**Documentation comme sous-produit.** La spec, les décisions et les cas de test existent parce que
le flow les impose, pas parce que quelqu'un a pris le temps de les écrire après coup.

## 6.2 Les limites constatées

**« Vert » ne veut pas dire « correct ».** Tests verts et revue positive après la phase 2, et
pourtant deux failles et quatre défauts d'interface. Les agents testent ce qu'ils ont imaginé.
Il faut des points de vue adverses et des tests de bout en bout.

**Le modèle réduit parfois la demande à ce qu'il sait faire.** Demande : une ligne du temps.
Livré : une liste triée, avec une justification technique plausible. Sans relecture humaine du
*résultat* (pas seulement des rapports), ça passait.

**Les rapports d'agents sont convaincants même quand ils ont tort.** Un agent qui se trompe
écrit avec la même assurance qu'un agent qui a raison. Il faut vérifier soi-même ce qui compte :
lancer les tests, ouvrir l'application.

**L'environnement est fragile.** Sessions, worktrees, processus orphelins, configuration chargée
au démarrage : la majorité des pannes de la répétition (chapitre 5) étaient de cet ordre.

**Le coût n'est pas nul.** ~2,3 millions de tokens pour ce projet. Selon le modèle et le
contrat, cela représente quelques dizaines d'euros. Négligeable face à des jours-homme, mais pas
face à un développeur qui fait une petite modification lui-même en dix minutes.

**Le temps de mise en place.** Le harness (agents, hooks, workflows, skills) a demandé plusieurs
heures de conception et de mise au point, puis des corrections après la répétition. C'est un
investissement qui se rentabilise sur plusieurs projets, pas sur un seul.

**La dépendance à des connaissances à jour.** Sur un stack de niche (SAP), la mémoire du modèle
est incomplète ou datée. Les serveurs MCP de documentation et les skills métier (plugin d'analyse) sont ce
qui rend le résultat crédible.

## 6.3 Les risques

| Risque | Exemple | Parade dans ce projet |
|---|---|---|
| Actions destructrices | `git reset --hard`, suppression récursive | hook `guard-bash` |
| Fuite ou publication | `git push` d'un code non relu, secrets | push bloqué, `.env` interdit en lecture, pas de secrets dans le dépôt |
| Dérive de périmètre | l'agent « améliore » ce qu'on ne lui a pas demandé | propriété des dossiers, contrat, revue de traçabilité |
| Dépendances non maîtrisées | ajout de paquets npm inconnus (supply chain) | hook : aucune nouvelle dépendance |
| Auto-élargissement des droits | un agent qui modifie ses propres permissions | refusé par le harness lui-même (constaté) |
| Faux sentiment de sécurité | tests verts, revue positive | attaquant + e2e + vérification humaine |
| Données sensibles | vraies données RH ou financières envoyées à un modèle | ici tout est fictif ; en vrai : anonymisation, contrats, hébergement |

## 6.4 Ce que devient le rôle du développeur

Le travail ne disparaît pas, il se déplace :

| Avant | Avec des agents |
|---|---|
| Écrire le code | Écrire le **cadre** : contrat, conventions, garde-fous, définition de « terminé » |
| Relire les PR des collègues | Relire les **résultats** des agents et **vérifier** leurs affirmations |
| Écrire les tests | Concevoir la **stratégie** de test (qui teste quoi, qui attaque) |
| Connaître la syntaxe | Connaître l'**architecture** et les **pièges** du stack |
| Débugger son code | Débugger l'**environnement** et le **harness** |

Les compétences qui comptent le plus dans ce projet : comprendre le métier (pour juger la spec),
connaître SAP CAP / Fiori (pour juger le code et repérer « une liste n'est pas une timeline »),
et l'ingénierie classique (git, processus, configuration).

## 6.5 Quand utiliser cette approche

**Plutôt oui :**
- périmètre décomposable en couches indépendantes ;
- stack avec de bonnes conventions et une documentation accessible (MCP) ;
- exigences testables ;
- tâches répétitives à volume (annotations, mappings, tests, migrations).

**Plutôt non (ou avec prudence) :**
- décisions d'architecture structurantes non encore prises ;
- besoin flou que personne ne peut valider ;
- code critique sans possibilité de tests automatiques ;
- données réelles sensibles sans cadre contractuel.

## 6.6 En une phrase

Les agents ne remplacent pas l'ingénierie logicielle : ils la **rendent obligatoire**. Plus le
cadre est solide (spec, contrat, hooks, tests, revue humaine), plus ils sont utiles ; sans cadre,
ils produisent vite quelque chose qui a l'air juste.

[← Chapitre précédent](05-retour-experience.md) · [Sommaire](../../README.md) · [Chapitre suivant →](07-reproduire.md)

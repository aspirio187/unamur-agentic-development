# 4. Le flow, phase par phase

[← Chapitre précédent](03-architecture.md) · [Sommaire](../../README.md) · [Chapitre suivant →](05-retour-experience.md)

Le projet se déroule en quatre phases, chacune portée par un workflow. Entre les phases, un
**point de contrôle humain**. Message clé : *l'humain décide, les agents exécutent, le harness
vérifie*.

```
 brief + workshop
       │
 [Phase 0] tentative de coder sans spec ──► refusée par le hook spec-gate
       │
 [Phase 1] staffing-spec ──► spec « Draft »  ──► ✋ validation humaine ──► « Ready for build »
       │
 [Phase 2] staffing-build ──► app + tests verts
       │
 [Phase 3] staffing-verify ──► attaques, revue, test navigateur ──► corrections
       │
 [Phase 4] staffing-change ──► nouvelle demande cliente traitée comme change request
```

## Phase 0 — Démontrer le garde-fou

On demande directement : « écris `db/schema.cds` ». Le hook `spec-gate` refuse :
*« Spec status is "missing". No code under db/, srv/ or app/ before … Ready for build »*.

Ce que ça montre : la règle « pas de code sans spec » n'est pas une recommandation que le modèle
peut oublier, c'est une barrière du harness.

## Phase 1 — Analyse (`staffing-spec`)

1. **`spec-analyst`** lit le brief et le workshop et utilise les skills d'analyse :
   - `gather-requirements` → [`requirements.md`](../specs/requirements.md) : chaque exigence
     `REQ-n` cite sa source (fichier + personne). Les contradictions sont listées, pas tranchées.
   - `new-spec` → [`staffing-spec.md`](../specs/staffing-spec.md) : périmètre, modèle de données,
     contrat d'API, règles avec critères d'acceptation `AC-n` (Given/When/Then) et messages
     d'erreur exacts, UI, données de mock nécessaires, hypothèses.
   - `log-decision` → [`decision-log.md`](../specs/decision-log.md) : chaque point ouvert avec
     qui décide et l'hypothèse par défaut.
2. **Trois relecteurs indépendants** en parallèle : la cliente (« ça résout mon problème ? »),
   un architecte CAP (« c'est constructible ? »), un test manager (« c'est testable ? »).
3. **Révision** : le `spec-analyst` intègre les remarques justifiées, rejette les autres avec une
   raison, puis le skill `spec-readiness` vérifie qu'un développeur peut construire tel quel.

**Point de contrôle :** l'humain relit et valide. Pour la contradiction des 110 % : la spec ne
l'a pas tranchée, elle propose une hypothèse (limite stricte = FTE) et demande la décision.

Résultat réel : 9 exigences, 19 critères d'acceptation, 18 remarques de relecture, 9 décisions
ouvertes documentées. ~11 minutes.

## Phase 2 — Construction (`staffing-build`)

1. **Quatre agents en parallèle**, chacun dans ses dossiers, sur le contrat de la spec :
   mocks SF/S4, backend CAP, UI Fiori, et le `test-engineer` qui écrit déjà les tests à partir
   des `AC-n` (sans pouvoir les lancer : l'app n'existe pas encore).
2. **Pendant ce temps, les hooks travaillent** : chaque fichier `.cds` est compilé à l'écriture.
   Si un agent référence quelque chose qu'un autre agent n'a pas encore écrit, le hook l'avertit
   *sans bloquer* (« c'est probablement en cours dans un autre dossier, n'y touche pas »).
3. **Tests** : le `test-engineer` lance `npm test` et trie : bug de test (il corrige) ou bug
   d'application (il signale, avec le critère concerné et l'agent propriétaire).
4. **Boucle de correction** : chaque bug est renvoyé à l'agent propriétaire, puis on relance.
   Maximum 2 tours, pour ne pas boucler indéfiniment.
5. **Revue** : `code-reviewer` reconstruit la matrice REQ → code → test et vérifie qu'aucun agent
   n'a écrit hors de ses dossiers.

Résultat réel : 21 tests sur 21 verts au premier passage, verdict « READY FOR DEMO ». ~11 minutes.
(Le chapitre 5 explique pourquoi « vert » ne voulait pas dire « fini ».)

## Phase 3 — Vérification (`staffing-verify`)

1. **L'attaquant** écrit des tests dont le seul but est de casser les règles : valeurs limites,
   périodes qui se touchent, employé licencié, modification d'une affectation confirmée,
   contournement du brouillon…
2. **Un relecteur indépendant**, qui n'a pas vu la revue précédente.
3. **Le testeur e2e** fait le parcours du staffing manager dans un vrai navigateur : liste,
   création d'une affectation, sur-allocation, dépassement de budget, confirmation.

Résultat réel : 2 attaques sur 12 ont réussi (de vraies failles), 5 étapes e2e sur 6 OK, 4
problèmes d'interface trouvés. Tout a été corrigé par les agents propriétaires, sur demande.

## Phase 4 — Change request (`staffing-change`)

La spec est signée, l'app tourne… et la cliente revient : *« C'est une app de staffing quand même,
je veux une ligne du temps. »*

1. Le skill `change-request` tranche **en citant la baseline signée** : la spec ne parle d'aucune
   vue chronologique → ce n'est pas un défaut, c'est une **évolution** (CR-001).
2. La spec passe en révision 3 (REQ-11, AC-20, AC-21), l'approbation est journalisée.
3. **Seuls les agents impactés** travaillent (backend + UI + tests). Les mocks ne bougent pas.
4. **Régression complète** : les 35 tests repassent.

Ce que ça montre : la gouvernance d'un projet (baseline, change request, traçabilité) peut être
outillée elle aussi — l'agent ne « rajoute pas juste la fonctionnalité ».

## Ce que fait l'humain dans tout ça

| Moment | Décision humaine |
|---|---|
| Avant | Écrire le brief, fixer le stack, le contrat et les garde-fous (le harness) |
| Phase 1 | Valider la spec, trancher les contradictions |
| Phase 2–3 | Lire les rapports, décider quoi corriger maintenant ou plus tard |
| Phase 4 | Accepter ou refuser le change request |
| Toujours | Pousser le code (`git push` est bloqué pour les agents) |

[← Chapitre précédent](03-architecture.md) · [Sommaire](../../README.md) · [Chapitre suivant →](05-retour-experience.md)

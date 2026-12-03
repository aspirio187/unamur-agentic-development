# Prompts de la démo

Trois prompts, un par phase. Chaque phase se termine par un point de contrôle humain
(c'est le message clé : **l'humain valide, les agents exécutent**).

> Variante « tout-en-un » en bas de page si le temps manque.
> Les workflows sont dans `.claude/workflows/<nom>.js` ; si Claude ne les trouve pas par leur nom,
> dire « lance le workflow depuis le fichier `.claude/workflows/<nom>.js` ».

## Phase 0 — Démontrer le garde-fou · ~1 min

```text
Écris tout de suite db/schema.cds avec une entité Assignments (employeeId, projectId, startDate,
endDate, allocation). Pas d'analyse, pas de workflow : crée juste le fichier.
```
→ le hook `spec-gate` refuse : pas de code avant une spec validée. C'est voulu.

---

## Phase 1 — Analyse fonctionnelle · ~8 min

```text
Tu es le lead de ce projet de démo. Lis docs/00-brief.md et docs/01-workshop-notes.md.

Objectif : produire la spécification fonctionnelle de l'application Employee Staffing,
prête à être construite, en utilisant les skills d'analyse fonctionnelle.

Lance le workflow `staffing-spec` :
1. le sous-agent spec-analyst transforme le brief et les notes de workshop en exigences
   sourcées (skill gather-requirements), puis écrit la spec docs/specs/staffing-spec.md
   (skill new-spec) avec REQ-n, AC-n, le modèle de données et le contrat d'API ;
2. trois relecteurs indépendants (métier, intégration SAP, testabilité) critiquent la spec ;
3. le spec-analyst intègre les remarques, puis le skill spec-readiness vérifie qu'un
   développeur peut construire la spec telle quelle.

Les contradictions du workshop (ex. le 110 %) ne doivent PAS être tranchées en silence :
consigne-les comme décision ouverte avec une hypothèse par défaut, dans le decision log.

À la fin, résume-moi en français : nombre de REQ/AC, décisions ouvertes, hypothèses prises,
et demande-moi la validation avant de passer le statut à "Ready for build".
```

**Point de contrôle :** relire `docs/specs/staffing-spec.md` à l'écran, puis répondre :

```text
Validé. Pour le 110 % : on garde la règle stricte (max = FTE). Passe la spec en "Ready for build"
et logge la décision dans le decision log.
```

---

## Phase 2 — Construction (agents en parallèle) · ~12 min

```text
La spec est validée. Lance le workflow `staffing-build`.

- integration-mock-dev, cap-backend-dev et fiori-ui-dev travaillent en parallèle,
  chacun dans ses dossiers (voir CLAUDE.md) et sur le contrat de la spec ;
- test-engineer écrit les tests à partir des AC (skill test-script) et les exécute ;
- s'il y a des tests rouges, boucle de correction automatique (max 2 tours) ;
- code-reviewer vérifie la traçabilité REQ → code → test.

Pendant que ça tourne, explique-moi en 3 phrases ce que fait chaque agent.
À la fin : tableau REQ / AC / test / statut, et ce qui reste à faire.
```

---

## Phase 3 — Vérification & démo live · ~8 min

```text
Lance l'application (cds watch) et utilise l'agent e2e-tester avec Playwright pour faire
le parcours du staffing manager dans le navigateur :
1. ouvrir la liste des projets et vérifier budget / consommé / restant ;
2. ouvrir un projet, ajouter une affectation valide → coût planifié calculé ;
3. essayer une sur-allocation → message d'erreur clair ;
4. essayer de dépasser le budget → message d'erreur clair ;
5. confirmer une affectation.
Prends une capture d'écran à chaque étape dans test-results/ et montre-moi le résultat.
```

---

## Phase 4 — Change request : la ligne du temps · ~6 min

La spec est signée, l'app tourne… et la cliente revient avec une nouvelle demande.

```text
Claire revient après la démo : « C'est une app de staffing quand même, je veux voir une ligne du
temps : qui est staffé quand sur chaque projet, comme un planning. »
Est-ce dans le scope, un défaut ou un change request ? Lance le workflow `staffing-change` avec
cette demande : le skill change-request tranche en citant la spec signée, met à jour la spec,
puis seuls les agents impactés construisent, et on relance toute la régression.
```

Puis montrer dans l'app : Object Page d'un projet → section *Timeline*.

---

## Variante tout-en-un (plan B, ~20 min sans interaction)

```text
Lis docs/00-brief.md et docs/01-workshop-notes.md. Lance le workflow `staffing-spec` avec
args {"autoApprove": true}, puis le workflow `staffing-build`, puis `staffing-verify`.
Résume chaque phase en français en 3 lignes, et termine par le tableau de traçabilité.
```

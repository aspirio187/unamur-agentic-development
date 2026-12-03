# Brief — Employee Staffing (idée initiale)

*Client fictif : **Mosa Consulting** (150 consultants, Namur & Bruxelles).*
*Demandeur : Claire Dubois, Head of Delivery.*

## Le problème

Aujourd'hui, le staffing des consultants sur les projets se fait dans un fichier Excel partagé.
Les données des employés viennent de **SAP SuccessFactors** (fiche employé, fonction, compétences,
taux de disponibilité) et les budgets projets viennent de **SAP S/4HANA** (éléments d'OTP / WBS,
budget et consommé). Personne ne voit en un coup d'œil :

- si un consultant est déjà staffé à 100 % sur la période,
- si le coût du staffing tient encore dans le budget restant du projet,
- qui a validé quoi.

## Ce qu'on veut

Une petite application SAP (CAP + Fiori) où un **staffing manager** peut :

1. voir la liste des projets avec leur budget S/4HANA (budget, consommé, restant) ;
2. ouvrir un projet et y **staffer des employés** issus de SuccessFactors :
   rôle, date de début, date de fin, pourcentage d'allocation, tarif journalier ;
3. voir le **coût planifié** de chaque affectation et du projet ;
4. être **bloqué** quand une affectation ferait dépasser 100 % d'allocation à l'employé
   ou ferait dépasser le budget restant du projet ;
5. **confirmer** une affectation (statut Draft → Confirmed) ou la rejeter.

Les affectations (le staffing lui-même) sont enregistrées dans la base de l'application.
SuccessFactors et S/4HANA restent les systèmes maîtres et sont **lus seulement**.

## Contraintes

- Pas d'accès aux vrais systèmes : SuccessFactors et S/4HANA doivent être **simulés**
  (~12 employés, ~5 projets/WBS suffisent), de façon à pouvoir brancher les vrais plus tard
  sans changer le code métier.
- Démo dans 30 minutes : le minimum qui fonctionne de bout en bout, testé.
- Hors scope : authentification réelle, workflow d'approbation multi-niveaux, reporting,
  déploiement BTP, timesheets.

# Journal des modifications

Les changements notables de socle-ui-table sont consignés ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet applique le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

### Ajouté

- Démo (`demo/`) : application Vite qui présente `SocleTable` (tri, redimensionnement, recherche, total, sélection, réglages d'apparence, thème sombre). Elle n'est pas livrée avec le paquet.

### Corrigé

- `SocleTable` : le slot des lignes n'est plus rendu deux fois à chaque mise à jour (une fois pour l'affichage, une fois pour détecter un tableau vide).

## [0.1.0] - 2026-12-01

### Ajouté

- `SocleTable`, `SocleHeadRow`, `SocleRow`, `SocleCell` et `table.ts` (`sortRows()`, `filterRows()`, `sumColumn()`), repris de socle-ui 0.8.0.
- Guide d'intégration [INTEGRATION.md](INTEGRATION.md) : installation, configuration de Vite, Tailwind et TypeScript, exemple complet, migration depuis les tableaux de socle-ui 0.8.0 et problèmes fréquents.

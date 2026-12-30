# Journal des modifications

Les changements notables de socle-ui-table sont consignés ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet applique le [versionnage sémantique](https://semver.org/lang/fr/).

## [0.6.1] - 2026-12-30

### Modifié

- `SocleTable` : la ligne survolée (`hover`) est entourée d'un contour de 2 px, plus visible, au lieu d'être teintée.

## [0.6.0] - 2026-12-30

### Ajouté

- `SocleTable` : prop `stripedColumns`, une colonne sur deux sur fond teinté. Cumulable avec `striped`.
- Token `--socle-table-stripe-bg` : teinte des lignes et colonnes alternées.

### Modifié

- `SocleTable` : la teinte par défaut de `striped` est un peu plus marquée, et plus claire que le fond du tableau en thème sombre (elle était plus foncée). Pour garder l'ancienne : `--socle-table-stripe-bg: var(--socle-color-surface-muted)`.

## [0.5.0] - 2026-12-29

### Ajouté

- Constante `version` : version du paquet, sous forme de chaîne (`import { version } from 'socle-ui-table'`).

## [0.4.1] - 2026-12-22

### Corrigé

- `SocleHeadRow`, `SocleTable` : les largeurs mémorisées par `storageKey` étaient effacées quand les colonnes arrivaient après le montage (chargées par une API). La largeur d'une colonne absente est maintenant gardée jusqu'à son retour.
- `SocleHeadRow`, `SocleTable` : après un changement de `storageKey` vers une clé sans largeurs enregistrées, celles de l'ancienne clé restaient appliquées. Les colonnes reprennent leur largeur initiale.
- `SocleHeadRow` : le nom accessible d'un en-tête ne contient plus la largeur de sa poignée (« Référence 100 »), et la poignée annonce sa largeur réelle au lieu de la plafonner à 100.
- `SocleHeadRow` : la poignée de la dernière colonne ne dépasse plus du tableau, ce qui faisait apparaître un défilement horizontal inutile.
- Colonnes `date` : une date qui n'existe pas (`2026-02-31`, `0000-00-00` de MySQL) était convertie en une autre date. Elle est maintenant invalide : en fin de liste au tri, et écrite telle quelle par `exportCsv()`.
- `exportCsv()` : un nombre renvoyé par `exportText` est écrit selon `locale` (« 1250,5 » et non « 1250.5 »).
- `exportCsv()` : un nombre dans une colonne sans `type` est écrit selon `locale`, et un nombre négatif n'y est plus préfixé d'une apostrophe.

## [0.4.0] - 2026-12-15

### Ajouté

- `SocleTable` : prop `lines` pour les traits entre les cellules : `'horizontal'` (par défaut, l'aspect actuel), `'vertical'`, `'both'` ou `'none'`.
- Type `TableLines`.
- Démo : choix des traits.

### Modifié

- Dans un `SocleTable`, `SocleRow` ne pose plus son trait bas lui-même : c'est le tableau qui trace les traits. Hors d'un `SocleTable`, la ligne le garde.

## [0.3.0] - 2026-12-02

### Ajouté

- `exportCsv(rows, columns, options?)` : écrit les lignes au format CSV (séparateur « ; », fins de ligne CRLF, nombres et dates lisibles par un tableur). Options : `columnNames`, `separator`, `header`, `escapeFormulas`, `locale`.
- `downloadCsv(rows, columns, filename?, options?)` : télécharge ce CSV dans un fichier (avec BOM UTF-8, pour les accents sous Excel).
- `TableColumn.exportText` : valeur écrite dans le fichier à la place de celle déduite de la valeur et du type.
- Type `ExportOptions`.
- Démo : bouton « Exporter en CSV » (lignes filtrées et triées, colonne de sélection exclue).

## [0.2.0] - 2026-12-01

### Ajouté

- Démo (`demo/`) : application Vite qui présente `SocleTable` (tri, redimensionnement, recherche, total, sélection, réglages d'apparence, thème sombre). Elle n'est pas livrée avec le paquet.
- `TableColumn.searchText` : texte cherché par `filterRows()` à la place de celui déduit de la valeur, par exemple le montant tel qu'affiché.

### Modifié

- `filterRows()` :
  - Une recherche de plusieurs mots trouve les lignes qui contiennent chacun d'eux, dans n'importe quelle colonne cherchée (« dupont 2026 »). Avant, la phrase entière devait se trouver telle quelle dans une même colonne. Une expression entre guillemets (`"…"` ou `« … »`) garde ce comportement.
  - Les colonnes `number` et `date` se trouvent aussi sous leur forme écrite dans la langue (« 1 250,5 », « 24/11/2026 », « novembre »).
  - Les ligatures (« œ »), les apostrophes typographiques et les espaces insécables sont ignorés, comme la casse et les accents.

### Corrigé

- `SocleTable` : le slot des lignes n'est plus rendu deux fois à chaque mise à jour (une fois pour l'affichage, une fois pour détecter un tableau vide).

## [0.1.0] - 2026-12-01

### Ajouté

- `SocleTable`, `SocleHeadRow`, `SocleRow`, `SocleCell` et `table.ts` (`sortRows()`, `filterRows()`, `sumColumn()`), repris de socle-ui 0.8.0.
- Guide d'intégration [INTEGRATION.md](INTEGRATION.md) : installation, configuration de Vite, Tailwind et TypeScript, exemple complet, migration depuis les tableaux de socle-ui 0.8.0 et problèmes fréquents.

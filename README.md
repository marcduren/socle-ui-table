# socle-ui-table

Tableau Vue 3 accessible, compagnon de [socle-ui](https://github.com/marcduren/socle-ui) : en-têtes triables et redimensionnables, lignes, cellules alignées selon la colonne, et fonctions utilitaires (tri, recherche, total, export CSV).

[Aperçu](https://www.socle-ui-table.pnum.fr/)

| Composant | Rôle |
| --- | --- |
| [`SocleTable`, `SocleRow`, `SocleCell`](docs/SocleTable.md) | Tableau complet : en-têtes triables et redimensionnables, lignes, cellules alignées selon la colonne |
| [`SocleHeadRow`](docs/SocleHeadRow.md) | Ligne d'en-têtes de tableau : colonnes redimensionnables et triables |

Fonctions (`table.ts`) : `sortRows()`, `filterRows()`, `sumColumn()`, `exportCsv()`, `downloadCsv()`, et les types `TableColumn`, `TableSort`, `SortDirection`, `ColumnType`, `CellAlign`, `ExportOptions`.

## Prérequis

- **Vue ≥ 3.5** et **Tailwind CSS v4**.
- **socle-ui ≥ 0.8.0**, qui fournit les tokens de couleur (`--socle-color-*`).
- Un bundler qui compile les SFC et le TypeScript (Vite + `@vitejs/plugin-vue`, par exemple). Le paquet est distribué en sources (`.vue`, `.ts`), sans étape de build.

## Installation

Dans la feuille CSS principale de l'application, après Tailwind et socle-ui :

```css
@import "tailwindcss";
@import "socle-ui/tailwind.css";
@import "socle-ui-table/tailwind.css";
```

```ts
import { SocleTable, SocleRow, SocleCell, sortRows, type TableColumn } from 'socle-ui-table'
```

Chaque composant peut aussi être importé seul :

```ts
import SocleTable from 'socle-ui-table/SocleTable.vue'
```

La version du paquet est exportée, pour l'afficher ou la journaliser :

```ts
import { version } from 'socle-ui-table' // '0.5.0'
```

> Le guide [INTEGRATION.md](INTEGRATION.md) détaille l'intégration dans un projet Vite + Vue + Tailwind, étape par étape : installation, configuration de Tailwind et TypeScript, exemple complet, migration depuis les tableaux de socle-ui et problèmes fréquents.

## Démo

Le dossier `demo/` contient une application Vite + Vue 3 + Tailwind CSS v4 : un tableau de commandes avec tri, colonnes redimensionnables (largeurs mémorisées dans `localStorage`), recherche (`filterRows()`), total (`sumColumn()`), export CSV (`downloadCsv()`), sélection de lignes, lignes et colonnes alternées, mode resserré, taille du texte et thème sombre. Elle importe `socle-ui-table` depuis le dossier parent (alias Vite) et socle-ui depuis npm.

```sh
cd demo
npm install
npm run dev
```

## Personnalisation

- `--socle-table-font-size` : taille du texte des tableaux (défaut `text-sm`), sur `:root` ou sur un seul tableau.
- Les couleurs suivent les tokens de socle-ui (`--socle-color-accent`, `--socle-color-surface`…).

## Licence

MIT

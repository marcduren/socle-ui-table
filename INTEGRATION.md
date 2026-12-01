# Intégrer socle-ui-table dans un projet Vite + Vue + Tailwind

Ce guide décrit comment utiliser les tableaux socle-ui-table dans une application Vite + Vue 3 + Tailwind CSS v4. Pour la description des composants eux-mêmes, voir le [README](README.md) et le dossier [`docs/`](docs/) (un fichier par composant).

socle-ui-table est un compagnon de [socle-ui](https://github.com/marcduren/socle-ui) : les tableaux en lisent les tokens de couleur et d'arrondi. L'application doit donc d'abord intégrer socle-ui, en suivant son propre guide, [INTEGRATION.md](https://github.com/marcduren/socle-ui/blob/master/INTEGRATION.md). Ce guide-ci ne reprend que ce qui est propre aux tableaux.

Comme socle-ui, le paquet est distribué **en sources** (`.vue`, `.ts`), sans étape de build : c'est le Vite de l'application qui compile les composants.

## Sommaire

1. [Prérequis](#1-prérequis)
2. [Installer le paquet](#2-installer-le-paquet)
3. [Configurer Vite](#3-configurer-vite)
4. [Configurer Tailwind](#4-configurer-tailwind)
5. [Configurer TypeScript](#5-configurer-typescript)
6. [Utiliser les composants](#6-utiliser-les-composants)
7. [Migrer depuis les tableaux de socle-ui](#7-migrer-depuis-les-tableaux-de-socle-ui)
8. [Récapitulatif](#8-récapitulatif)
9. [Problèmes fréquents](#9-problèmes-fréquents)

## 1. Prérequis

| Outil | Version |
| --- | --- |
| Vue | ≥ 3.5 (`defineModel`, composants génériques) |
| Tailwind CSS | v4, avec le plugin `@tailwindcss/vite` |
| socle-ui | ≥ 0.8.0, déjà intégré à l'application |
| Vite | avec `@vitejs/plugin-vue` |

`vue`, `tailwindcss` et `socle-ui` sont des **dépendances paires** (`peerDependencies`) : socle-ui-table ne les installe pas, c'est l'application qui les fournit.

Côté navigateurs, les tableaux n'utilisent rien de récent au-delà de ce qu'exige déjà socle-ui : Pointer Events pour le redimensionnement, `Intl.Collator` pour le tri, `localStorage` (facultatif) pour mémoriser les largeurs.

## 2. Installer le paquet

### Depuis le dépôt Git

```sh
npm install "github:marcduren/socle-ui-table#v0.2.0"
# forme longue équivalente :
# npm install "git+https://github.com/marcduren/socle-ui-table.git#v0.2.0"
```

- Indiquez un tag ou un commit après `#` pour figer la version. Sans cela, `npm install` peut récupérer une autre version d'une machine à l'autre.
- Le dépôt est public sur GitHub ([marcduren/socle-ui-table](https://github.com/marcduren/socle-ui-table)) : aucune authentification n'est nécessaire.

### Depuis le registre npm (une fois le paquet publié)

```sh
npm install socle-ui-table
```

### Depuis un dossier local (pour développer les tableaux et l'application en même temps)

```sh
npm install ../socle-ui-table
```

npm crée un **lien symbolique** `node_modules/socle-ui-table` vers le dossier : toute modification d'un composant est visible immédiatement dans l'application. Ce mode demande le réglage `dedupe` décrit à l'[étape 3](#3-configurer-vite).

### Depuis une archive

Dans le dossier de socle-ui-table :

```sh
npm pack            # produit socle-ui-table-0.2.0.tgz
```

Puis dans l'application :

```sh
npm install ../chemin/vers/socle-ui-table-0.2.0.tgz
```

L'archive ne contient que les fichiers listés dans le champ `files` du `package.json` : composants, `index.ts`, `table.ts`, `tailwind.css`, `docs/` et `CHANGELOG.md`.

## 3. Configurer Vite

Aucun réglage propre aux tableaux : la configuration demandée par socle-ui suffit.

```ts
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    // Une seule copie de Vue, même si socle-ui ou socle-ui-table est installé par lien symbolique.
    dedupe: ['vue'],
  },
})
```

`dedupe: ['vue']` n'est indispensable qu'avec une installation par lien symbolique : Vite suivrait le lien jusqu'au vrai dossier, et les `import 'vue'` des composants y chercheraient une autre copie de Vue. Avec une installation depuis Git ou une archive, le réglage est sans effet : autant le laisser.

## 4. Configurer Tailwind

Tailwind v4 **ignore `node_modules`** lors de la détection automatique des sources. Sans import, les classes des tableaux ne sont pas générées et ils s'affichent sans style.

Dans la feuille CSS principale de l'application (par exemple `src/style.css`), **après** Tailwind et socle-ui :

```css
@import "tailwindcss";
@import "socle-ui/tailwind.css";
@import "socle-ui-table/tailwind.css";
```

`socle-ui-table/tailwind.css` :

- fait analyser les composants par Tailwind (`@source`, avec un chemin relatif au paquet : la ligne est la même quel que soit l'emplacement de la feuille) ;
- définit l'utilitaire de taille `text-socle-table`, réglé par le token `--socle-table-font-size` (défaut `text-sm`) ;
- ajoute la classe `socle-table-resizing`, posée sur `<html>` pendant un redimensionnement de colonne (curseur et sélection de texte).

Les couleurs (`bg-socle-surface`, `text-socle-text-muted`, `bg-socle-accent`…) et arrondis (`rounded-socle`) utilisés par les tableaux viennent de `socle-ui/tailwind.css` : c'est pourquoi celui-ci doit être importé avant.

## 5. Configurer TypeScript

Cette étape ne concerne que les projets qui vérifient les types avec `vue-tsc`, et elle est déjà faite si socle-ui est intégré.

```json
{
  "compilerOptions": {
    "moduleResolution": "Bundler"
  }
}
```

- `"moduleResolution": "Bundler"` permet à TypeScript de lire le champ `exports` du paquet (`socle-ui-table`, `socle-ui-table/SocleTable.vue`, `socle-ui-table/table`).
- Le paquet contient des sources `.ts` et non des `.d.ts` : `vue-tsc` vérifie aussi son code, avec les options du projet (`skipLibCheck` ne s'applique pas). Le code est celui de socle-ui 0.8.0, vérifié dans sa démo en `strict` avec `noUncheckedIndexedAccess`.

## 6. Utiliser les composants

### Un tableau trié, filtré, avec total

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { SocleInput } from 'socle-ui'
import {
  SocleCell,
  SocleRow,
  SocleTable,
  filterRows,
  sortRows,
  sumColumn,
  type TableColumn,
  type TableSort,
} from 'socle-ui-table'

interface Order {
  id: number
  ref: string
  client: string
  date: string // '2026-11-26'
  amount: number
}

const orders = ref<Order[]>([])

const columns: TableColumn<Order>[] = [
  { name: 'ref', label: 'Référence', sortable: true, width: 150 },
  { name: 'client', label: 'Client', sortable: true, width: 220 },
  { name: 'date', label: 'Date', type: 'date', sortable: true, width: 120 },
  { name: 'amount', label: 'Montant', type: 'number', sortable: true, width: 130 },
]

const sort = ref<TableSort | null>(null)
const query = ref('')

// Filtrer d'abord, puis trier.
const filtered = computed(() => filterRows(orders.value, columns, query.value, ['ref', 'client']))
const rows = computed(() => sortRows(filtered.value, columns, sort.value))
const total = computed(() => sumColumn(filtered.value, columns, 'amount'))

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const day = new Intl.DateTimeFormat('fr-FR')
</script>

<template>
  <SocleInput v-model="query" label="Rechercher" type="search" />

  <SocleTable
    v-model:sort="sort"
    :columns="columns"
    caption="Commandes"
    storage-key="mon-app:commandes-largeurs"
    striped
  >
    <SocleRow v-for="o in rows" :key="o.id">
      <SocleCell header>{{ o.ref }}</SocleCell>
      <SocleCell>{{ o.client }}</SocleCell>
      <SocleCell>{{ day.format(new Date(o.date)) }}</SocleCell>
      <SocleCell>{{ euros.format(o.amount) }}</SocleCell>
    </SocleRow>

    <template #empty>Aucune commande ne correspond.</template>
  </SocleTable>

  <p>Total : {{ euros.format(total) }}</p>
</template>
```

Points à retenir :

- **Les composants ne trient ni ne filtrent** : `SocleTable` tient à jour `v-model:sort`, et c'est l'application qui prépare ses lignes avec `sortRows()` et `filterRows()` (ou ses propres fonctions, par exemple pour un tri côté serveur). Le `name` de chaque colonne fait le lien entre l'état du tri et les données.
- **Une `SocleCell` par colonne, dans l'ordre de `columns`** : chaque cellule lit la colonne de même position pour s'aligner (`number` à droite, chiffres tabulaires).
- **Le tri porte sur les valeurs brutes**, pas sur l'affichage : gardez des nombres et des dates ISO dans les données, formatez seulement dans le gabarit.
- **`storage-key`** mémorise les largeurs dans `localStorage`. Choisissez une clé par tableau, préfixée par l'application si plusieurs partagent le domaine.
- **`caption`** donne un titre au tableau, lu par les lecteurs d'écran ; `header` sur la cellule qui identifie la ligne.

### Import d'un seul composant ou des seules fonctions

```ts
import SocleTable from 'socle-ui-table/SocleTable.vue'
import { sortRows, type TableColumn } from 'socle-ui-table/table'
```

`socle-ui-table/table` ne contient que les types et les fonctions, sans composant : utile dans un store ou un service.

### Ligne d'en-têtes seule

Pour garder la main sur le `<table>` (tableau existant, structure particulière), `SocleHeadRow` s'utilise seul entre `<thead>` et `</thead>`. Voir [docs/SocleHeadRow.md](docs/SocleHeadRow.md).

### Taille du texte

```css
/* Tous les tableaux de l'application, après les imports */
:root { --socle-table-font-size: var(--text-xs); }
```

Ou sur un seul tableau : `<SocleTable style="--socle-table-font-size: var(--text-base)" …>`. Les couleurs suivent les tokens de socle-ui (`--socle-color-accent`, `--socle-color-surface`…), à redéfinir comme indiqué dans son README.

Le détail des props, slots et `v-model` est dans [docs/SocleTable.md](docs/SocleTable.md) et [docs/SocleHeadRow.md](docs/SocleHeadRow.md).

## 7. Migrer depuis les tableaux de socle-ui

Jusqu'à la version 0.8.0, `SocleTable`, `SocleHeadRow`, `SocleRow`, `SocleCell` et `table.ts` faisaient partie de socle-ui. socle-ui-table 0.1.0 les reprend **à l'identique** : mêmes props, `v-model`, slots, fonctions et types. La migration se limite aux imports.

1. Installer le paquet ([étape 2](#2-installer-le-paquet)).
2. Ajouter `@import "socle-ui-table/tailwind.css";` après celui de socle-ui ([étape 4](#4-configurer-tailwind)).
3. Remplacer les imports :

   | Avant | Après |
   | --- | --- |
   | `import { SocleTable, SocleRow, SocleCell } from 'socle-ui'` | `import { SocleTable, SocleRow, SocleCell } from 'socle-ui-table'` |
   | `import { SocleHeadRow } from 'socle-ui'` | `import { SocleHeadRow } from 'socle-ui-table'` |
   | `import { SocleTableHead } from 'socle-ui'` (alias déprécié) | `import { SocleHeadRow } from 'socle-ui-table'` |
   | `import { sortRows, filterRows, sumColumn } from 'socle-ui'` | `import { sortRows, filterRows, sumColumn } from 'socle-ui-table'` |
   | `import type { TableColumn, TableSort } from 'socle-ui'` | `import type { TableColumn, TableSort } from 'socle-ui-table'` |
   | `import … from 'socle-ui/table'` | `import … from 'socle-ui-table/table'` |
   | `import SocleTable from 'socle-ui/SocleTable.vue'` | `import SocleTable from 'socle-ui-table/SocleTable.vue'` |

   Pour les retrouver :

   ```sh
   grep -rnE "Socle(Table|TableHead|HeadRow|Row|Cell)|sortRows|filterRows|sumColumn|TableColumn|TableSort|SortDirection|ColumnType|CellAlign|socle-ui/table" src/
   ```

4. Les clés `storage-key` et le token `--socle-table-font-size` ne changent pas : les largeurs mémorisées par les utilisateurs sont conservées.

**Ne mélangez pas les deux sources.** Un `SocleTable` de socle-ui et un `SocleCell` de socle-ui-table ne partagent pas le même contexte (`provide` / `inject`) : les cellules ne trouveraient plus leur colonne (alignement des montants, espacement `dense`). Importez tous les composants de tableau du même paquet.

## 8. Récapitulatif

| Étape | Fichier | À faire |
| --- | --- | --- |
| Prérequis | | socle-ui ≥ 0.8.0 intégré ([son guide](https://github.com/marcduren/socle-ui/blob/master/INTEGRATION.md)) |
| Installation | `package.json` | `npm install "github:marcduren/socle-ui-table#v0.2.0"`, ou depuis un dossier ou une archive |
| Vite | `vite.config.ts` | rien de plus que pour socle-ui |
| Tailwind | `src/style.css` | `@import "socle-ui-table/tailwind.css";` après `@import "socle-ui/tailwind.css";` |
| TypeScript | `tsconfig.json` | `"moduleResolution": "Bundler"` (déjà fait pour socle-ui) |
| Code | composants | `import { … } from 'socle-ui-table'` |

## 9. Problèmes fréquents

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Tableau sans style (bordures, espacements, flèches de tri absents) | Tailwind n'analyse pas le paquet | Ajouter `@import "socle-ui-table/tailwind.css";` ([étape 4](#4-configurer-tailwind)) |
| Structure correcte mais sans couleurs | socle-ui absent, ou son `tailwind.css` non importé | Intégrer socle-ui et importer `socle-ui/tailwind.css` avant celui des tableaux |
| Texte du tableau à la taille par défaut du navigateur | Utilitaire `text-socle-table` non défini | Même cause : import de `socle-ui-table/tailwind.css` manquant |
| Le clic sur un en-tête change la flèche mais pas l'ordre des lignes | Les lignes ne passent pas par `sortRows()` | Trier dans un `computed` : `sortRows(rows, columns, sort.value)` ([étape 6](#6-utiliser-les-composants)) |
| Montants alignés à gauche alors que la colonne est `number` | Cellules décalées par rapport à `columns`, ou composants importés de deux paquets | Une `SocleCell` par colonne, dans l'ordre ; tout importer de `socle-ui-table` ([étape 7](#7-migrer-depuis-les-tableaux-de-socle-ui)) |
| Tri incohérent sur une colonne de montants ou de dates | Valeurs déjà formatées dans les données (`"1 234,50 €"`) | Garder les valeurs brutes, ou fournir `value` / `compare` dans la colonne |
| Largeurs non mémorisées | Pas de `storage-key`, ou `localStorage` bloqué (navigation privée, rendu serveur) | Ajouter `storage-key`, ou gérer `v-model:widths` soi-même |
| `Failed to resolve import "vue"` ou plusieurs instances de Vue | Installation par lien symbolique | `resolve.dedupe: ['vue']` ([étape 3](#3-configurer-vite)) |
| `Cannot find module 'socle-ui-table/…'` dans l'éditeur ou `vue-tsc` | Résolution de modules inadaptée | `"moduleResolution": "Bundler"` ([étape 5](#5-configurer-typescript)) |
| `npm install` échoue sur l'URL Git | Git absent, ou tag / commit inexistant après `#` | Installer Git, vérifier la référence sur [GitHub](https://github.com/marcduren/socle-ui-table) |

[← Retour au README](../README.md)

# SocleTable, SocleRow, SocleCell

Tableau complet, prêt à l'emploi : `SocleTable` pose le conteneur défilant, le `<table>`, les en-têtes ([`SocleHeadRow`](SocleHeadRow.md) : tri et redimensionnement des colonnes) et le corps. Les lignes s'écrivent avec `SocleRow` et `SocleCell`.

Comme `SocleHeadRow`, `SocleTable` ne trie pas les lignes : il tient à jour `v-model:sort`, et l'appelant trie ses données, avec [`sortRows()`](SocleHeadRow.md#tri--sortrows) ou sa propre fonction. Il ne filtre pas non plus : voir [`filterRows()` et `sumColumn()`](#recherche-et-total--filterrows-sumcolumn). L'export des lignes en CSV est décrit dans [`exportCsv()` et `downloadCsv()`](#export--exportcsv-downloadcsv).

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { SocleCell, SocleRow, SocleTable, sortRows, type TableColumn, type TableSort } from 'socle-ui-table'

const columns: TableColumn<Order>[] = [
  { name: 'ref', label: 'Référence', sortable: true, width: 150 },
  { name: 'client', label: 'Client', sortable: true, width: 220 },
  { name: 'date', label: 'Date', type: 'date', sortable: true, width: 120 },
  { name: 'amount', label: 'Montant', type: 'number', sortable: true, width: 130 },
]

const sort = ref<TableSort | null>(null)
const rows = computed(() => sortRows(orders.value, columns, sort.value))
</script>

<template>
  <SocleTable v-model:sort="sort" :columns="columns" caption="Commandes" storage-key="commandes-largeurs">
    <SocleRow v-for="o in rows" :key="o.id">
      <SocleCell header>{{ o.ref }}</SocleCell>
      <SocleCell>{{ o.client }}</SocleCell>
      <SocleCell>{{ formatDate(o.date) }}</SocleCell>
      <SocleCell>{{ formatAmount(o.amount) }}</SocleCell>
    </SocleRow>

    <template #empty>Aucune commande.</template>
  </SocleTable>
</template>
```

Chaque `SocleCell` occupe la colonne de même position dans `columns` : la cellule « Montant » ci-dessus, dans une colonne `number`, est alignée à droite d'elle-même.

## Recherche et total : `filterRows()`, `sumColumn()`

Deux fonctions accompagnent `sortRows()` pour préparer les lignes. Comme elle, elles ne modifient pas les données et lisent la valeur d'une colonne dans `column.value`, ou à défaut dans `row[name]`.

```vue
<script setup lang="ts">
import { filterRows, sortRows, sumColumn } from 'socle-ui-table'

const query = ref('')
const filtered = computed(() => filterRows(orders.value, columns, query.value, ['ref', 'client']))
const rows = computed(() => sortRows(filtered.value, columns, sort.value))
const total = computed(() => sumColumn(filtered.value, columns, 'amount'))
</script>

<template>
  <SocleInput v-model="query" type="search" placeholder="Rechercher…" />
  <SocleTable v-model:sort="sort" :columns="columns" caption="Commandes">
    <SocleRow v-for="o in rows" :key="o.id">…</SocleRow>
    <template #empty>Aucune commande ne correspond.</template>
  </SocleTable>
  <p>Total : {{ formatAmount(total) }}</p>
</template>
```

Filtrez d'abord, puis triez : le tri porte sur moins de lignes.

### `filterRows()`

```ts
filterRows(rows, columns, query, columnNames?, locale = 'fr-FR'): R[]
```

Renvoie les lignes qui contiennent **tous les mots** de `query`, chacun dans l'une des colonnes cherchées.

- **Plusieurs mots** : « dupont 2026 » trouve les lignes qui contiennent « dupont » et « 2026 », même dans deux colonnes différentes. L'ordre des mots ne compte pas.
- **Expressions** : entre guillemets, `"rue des lilas"` ou `« rue des lilas »`, les mots doivent se suivre. Un nombre à milliers espacés (« 12 000 », « 1 250,5 ») compte comme un seul terme.
- **Écriture ignorée** : casse, accents (« creche » trouve « Crèche »), ligatures (« oeuvre » trouve « œuvre »), apostrophes typographiques, espaces insécables et blancs multiples.
- **Nombres et dates** : une colonne `number` se trouve aussi sous sa forme écrite dans la langue (`1250.5` : « 1250.5 », « 1250,5 », « 1 250,5 »). Une colonne `date` se trouve aussi en date courte et en date longue (« 24/11/2026 », « 24 novembre 2026 », donc « novembre »). Les valeurs vides ou invalides gardent leur seul texte brut.
- **Texte affiché** : quand la cellule montre autre chose (un montant en euros, le libellé d'un code), donnez à la colonne `searchText`, qui fournit le texte à chercher à la place des formes ci-dessus :

  ```ts
  const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
  { name: 'amount', label: 'Montant', type: 'number', searchText: (o) => (o.amount == null ? '' : euros.format(o.amount)) }
  ```

- `columnNames` limite la recherche à ces colonnes. Sans ce paramètre, ou avec une liste vide, toutes les colonnes sont parcourues.
- Une recherche vide (ou faite seulement d'espaces) renvoie une copie de toutes les lignes.

### `sumColumn()`

```ts
sumColumn(rows, columns, columnName): number
```

Renvoie la somme des valeurs de la colonne `columnName` sur les lignes données. Passez les lignes filtrées pour un total qui suit la recherche.

- Les nombres et les chaînes écrites à la française (« 1 234,50 ») sont additionnés, comme pour le tri des colonnes `number`.
- Les valeurs vides ou non numériques sont ignorées.
- Une colonne absente de `columns` donne `0`.

## Export : `exportCsv()`, `downloadCsv()`

Même principe que les fonctions précédentes : passez les lignes que l'utilisateur voit (filtrées, puis triées), le fichier contient exactement cela.

```vue
<script setup lang="ts">
import { downloadCsv } from 'socle-ui-table'

const exportable = ['ref', 'client', 'date', 'amount'] // sans la colonne de sélection
const exporter = () => downloadCsv(rows.value, columns, 'commandes.csv', { columnNames: exportable })
</script>

<template>
  <button type="button" @click="exporter">Exporter en CSV</button>
</template>
```

```ts
exportCsv(rows, columns, options?): string
downloadCsv(rows, columns, filename = 'export.csv', options?): void
```

`exportCsv()` renvoie le texte du CSV (pour l'envoyer à un serveur, le copier…) ; `downloadCsv()` le télécharge dans un fichier, côté navigateur uniquement, avec un BOM UTF-8 pour que les accents s'affichent bien sous Excel.

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `columnNames` | `string[]` | toutes | Colonnes exportées, par `name`. Une colonne qui n'est pas une donnée (sélection, actions) s'exclut en les listant. L'ordre est celui de `columns`. |
| `separator` | `string` | `';'` | Séparateur de champs (celui qu'Excel attend en français). `','` pour un CSV anglo-saxon. |
| `header` | `boolean` | `true` | Première ligne avec les libellés des colonnes. |
| `escapeFormulas` | `boolean` | `true` | Préfixe d'une apostrophe les textes qui commencent par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot, pour qu'un tableur ne les exécute pas comme une formule. Les nombres ne sont pas touchés. |
| `locale` | `string` | `'fr-FR'` | Langue des nombres : `1250,5` en français, `1250.5` avec `'en-US'`. |

- **Valeurs** : lues dans `column.value`, ou à défaut `row[name]`, comme pour le tri. Une colonne `number` est écrite sans séparateur de milliers (`1250,5`) et une colonne `date` en ISO (`2026-11-24`, avec l'heure si elle existe) : le tableur les reconnaît comme des nombres et des dates. Une valeur JavaScript de type `number` est écrite de la même façon dans une colonne sans `type`. Une date qui n'existe pas (`2026-02-31`, `0000-00-00`) garde son texte d'origine. Une valeur vide donne un champ vide.
- **Texte du fichier** : quand le fichier doit contenir autre chose que la valeur brute, donnez à la colonne `exportText` (un nombre renvoyé est écrit selon `locale`) :

  ```ts
  { name: 'status', label: 'Statut', exportText: (o) => STATUS_LABELS[o.status] }
  ```

- **Format** : RFC 4180, fins de ligne CRLF ; les champs qui contiennent le séparateur, un guillemet ou un saut de ligne sont entre guillemets (guillemets doublés).

## SocleTable

### Props

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `columns` | `TableColumn<R>[]` | (obligatoire) | Colonnes du tableau. Voir [`TableColumn`](SocleHeadRow.md#props). |
| `caption` | `string` | | Titre du tableau (`<caption>`), lu par les lecteurs d'écran. Recommandé. |
| `captionVisible` | `boolean` | `false` | Affiche le titre au-dessus du tableau (sinon, il est seulement lu). |
| `striped` | `boolean` | `false` | Une ligne sur deux sur fond teinté. |
| `stripedColumns` | `boolean` | `false` | Une colonne sur deux sur fond teinté (2e, 4e…). Cumulable avec `striped`. |
| `hover` | `boolean` | `true` | Entoure la ligne survolée d'un contour de 2 px. |
| `dense` | `boolean` | `false` | Cellules resserrées. |
| `lines` | `'horizontal' \| 'vertical' \| 'both' \| 'none'` | `'horizontal'` | Traits entre les cellules : entre les lignes, entre les colonnes, les deux, ou aucun. Le trait sous les en-têtes reste toujours affiché. |
| `autoTableWidth` | `boolean` | `true` | Transmis à `SocleHeadRow`. |
| `step` | `number` | `10` | Transmis à `SocleHeadRow`. |
| `storageKey` | `string` | | Transmis à `SocleHeadRow` : mémorise les largeurs dans `localStorage`. |
| `labels` | `Partial<{ resize: string }>` | | Transmis à `SocleHeadRow`. |

### Traits

`lines` choisit les traits qui séparent les cellules. Ils sont posés par le tableau : ils s'appliquent aux `SocleRow` comme aux `<tr>` écrits à la main.

```vue
<SocleTable lines="vertical" :columns="columns">…</SocleTable>  <!-- entre les colonnes -->
<SocleTable lines="both" :columns="columns">…</SocleTable>      <!-- grille complète -->
<SocleTable lines="none" :columns="columns">…</SocleTable>      <!-- aucun trait -->
```

### Lignes et colonnes alternées

`striped` et `stripedColumns` partagent la même teinte, réglable par le token `--socle-table-stripe-bg`. Par défaut, elle se place entre le fond du tableau (`--socle-color-surface`) et la teinte de survol de socle-ui (`--socle-color-surface-hover`), et suit donc le thème.

```css
/* Tous les tableaux de l'application */
:root { --socle-table-stripe-bg: var(--color-teal-50); }
[data-theme="dark"] { --socle-table-stripe-bg: var(--color-teal-950); }
```

```vue
<!-- Un seul tableau -->
<SocleTable striped style="--socle-table-stripe-bg: var(--color-amber-50)" :columns="columns">…</SocleTable>
```

### Taille du texte

Le texte du tableau (cellules, en-têtes, titre) suit le token `--socle-table-font-size`, par défaut `text-sm`. L'interligne suit la taille choisie.

```css
/* Tous les tableaux de l'application */
:root { --socle-table-font-size: var(--text-xs); }
```

```vue
<!-- Un seul tableau -->
<SocleTable style="--socle-table-font-size: var(--text-base)" :columns="columns">…</SocleTable>
```

À combiner avec `dense` pour un tableau compact.

### v-model

`v-model:sort` et `v-model:widths`, transmis à `SocleHeadRow` : voir [v-model](SocleHeadRow.md#v-model). Tous deux sont facultatifs.

### Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` | | Lignes du tableau : des `SocleRow` (des `<tr>` conviennent aussi). |
| `header` | `{ column, direction }` | Contenu d'un en-tête, à la place du libellé (transmis à `SocleHeadRow`). |
| `caption` | | Titre du tableau, à la place de la prop `caption`. |
| `empty` | | Affiché sur toute la largeur quand le slot par défaut ne rend aucune ligne (liste vide, filtre sans résultat). |

## SocleRow

Une ligne du corps : un `<tr>` aux bordures et teintes du tableau. Les attributs et écouteurs (`class`, `@click`, `data-*`…) passent sur le `<tr>`.

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `selected` | `boolean` | `false` | Teinte la ligne avec la couleur d'accent. |

`selected` n'est qu'un signal visuel : l'état sélectionné doit aussi se lire dans la ligne, par une case à cocher par exemple (voir la démo).

## SocleCell

Une cellule : `<td>`, ou `<th scope="row">` avec `header`. Les attributs (`class`, `colspan`…) passent sur l'élément.

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `header` | `boolean` | `false` | En-tête de ligne (`<th scope="row">`) : les lecteurs d'écran l'annoncent avec chaque cellule de la ligne. À donner à la cellule qui identifie la ligne (référence, nom). |
| `align` | `'left' \| 'center' \| 'right'` | selon la colonne | Alignement horizontal. Par défaut, à droite pour une colonne `number`, à gauche sinon. |
| `wrap` | `boolean` | `false` | Laisse le texte passer à la ligne au lieu de le tronquer (« … »). |

- **Colonne** : la cellule lit la colonne de même position dans `columns` (en comptant les `colspan` des cellules précédentes). Une colonne `number` est alignée à droite, en chiffres tabulaires, comme son en-tête.
- **Largeur** : les colonnes ont une largeur fixe ; le texte trop long est tronqué. Avec `wrap`, la ligne grandit en hauteur.
- **Espacement** : resserré quand `SocleTable` a `dense`.

## Accessibilité

- Donnez un titre au tableau (`caption`) : il est annoncé à l'entrée dans le tableau.
- Marquez la cellule qui identifie chaque ligne avec `header`.
- Le tri et le redimensionnement au clavier sont ceux de [`SocleHeadRow`](SocleHeadRow.md#accessibilité-et-clavier).
- Une colonne sans libellé visible (cases à cocher, actions) garde un libellé dans `columns`, masqué à l'écran avec le slot `header` :

```vue
<template #header="{ column }">
  <span v-if="column.name === 'select'" class="sr-only">{{ column.label }}</span>
  <template v-else>{{ column.label }}</template>
</template>
```

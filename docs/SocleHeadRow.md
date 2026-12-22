[← Retour au README](../README.md)

# SocleHeadRow

Ligne d'en-têtes d'un tableau, à placer entre `<thead>` et `</thead>`. Pour un tableau complet, prêt à l'emploi, voir [`SocleTable`](SocleTable.md), qui l'utilise. Les colonnes se redimensionnent à la souris, au doigt ou au clavier, et se trient d'un clic sur leur en-tête. Le composant ne trie pas les lignes : il tient à jour l'état du tri, et l'appelant trie ses données, avec `sortRows()` ou sa propre fonction. Le `name` de chaque colonne fait le lien entre les deux.

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { SocleHeadRow, sortRows, type TableColumn, type TableSort } from 'socle-ui-table'

const columns: TableColumn<Order>[] = [
  { name: 'ref', label: 'Référence', sortable: true, width: 150 },
  { name: 'client', label: 'Client', type: 'string', sortable: true, width: 220, minWidth: 100 },
  { name: 'date', label: 'Date', type: 'date', sortable: true, width: 120 },
  { name: 'amount', label: 'Montant', type: 'number', sortable: true, width: 130 },
  { name: 'note', label: 'Remarque', width: 200, resizable: false },
]

const sort = ref<TableSort | null>(null)
const widths = ref<Record<string, number>>({})
const rows = computed(() => sortRows(orders.value, columns, sort.value))
</script>

<template>
  <div class="overflow-x-auto">
    <table>
      <thead>
        <SocleHeadRow v-model:sort="sort" v-model:widths="widths" :columns="columns" />
      </thead>
      <tbody>
        <tr v-for="o in rows" :key="o.id">
          <td class="truncate">{{ o.ref }}</td>
          …
          <td class="truncate text-right">{{ o.amount }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
```

## Props

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `columns` | `TableColumn<R>[]` | (obligatoire) | Colonnes du tableau. |
| `autoTableWidth` | `boolean` | `true` | Passe le `<table>` en `table-layout: fixed` et lui donne pour largeur la somme des colonnes. Avec `false`, le composant ne touche pas au tableau. |
| `step` | `number` | `10` | Pas du redimensionnement au clavier, en pixels (×5 avec `Maj`). |
| `storageKey` | `string` | | Clé `localStorage` où mémoriser les largeurs. Voir [Mémoriser les largeurs](#mémoriser-les-largeurs). |
| `labels` | `Partial<{ resize: string }>` | | Nom accessible des poignées, suivi du libellé de la colonne (défaut : « Redimensionner la colonne »). |

```ts
import type { TableColumn, TableSort } from 'socle-ui-table'

interface TableColumn<R> {
  name: string                         // identifiant, transmis au tri ; sortRows() lit row[name]
  label: string                        // libellé affiché
  type?: 'string' | 'date' | 'number'  // défaut 'string' ; 'number' est aligné à droite
  sortable?: boolean                   // défaut false
  width?: number                       // largeur initiale en px, défaut 160
  minWidth?: number                    // défaut 80
  maxWidth?: number                    // pas de limite par défaut
  resizable?: boolean                  // défaut true
  value?: (row: R) => unknown          // valeur de la colonne, si ce n'est pas row[name] (tri, recherche, total, export)
  searchText?: (row: R) => string | null | undefined  // texte cherché par filterRows(), s'il diffère de la valeur
  exportText?: (row: R) => string | number | null | undefined  // valeur écrite par exportCsv(), si elle diffère de la valeur
  compare?: (a: R, b: R) => number     // comparaison personnalisée (ordre croissant)
}

interface TableSort {
  name: string                         // name de la colonne triée
  direction: 'asc' | 'desc'
}
```

## v-model

| Modèle | Valeur | Description |
| --- | --- | --- |
| `v-model:sort` | `TableSort \| null` | Colonne triée et sens. Un clic sur un en-tête passe de croissant à décroissant, puis sans tri. |
| `v-model:widths` | `Record<string, number>` | Largeurs modifiées par l'utilisateur, par `name` de colonne. Les colonnes absentes gardent leur `width`. Pour les mémoriser dans `localStorage`, `storageKey` suffit. |

Les deux modèles sont facultatifs : sans `v-model`, le composant garde son état pour lui.

## Tri : `sortRows()`

```ts
sortRows(rows, columns, sort, locale = 'fr-FR'): R[]
```

Renvoie une copie triée des lignes, sans modifier l'original. Le tri est stable, et les valeurs vides (`null`, `undefined`, `''`, nombre ou date invalide) vont toujours en fin de liste, quel que soit le sens. Selon le `type` de la colonne :

| Type | Comparaison |
| --- | --- |
| `string` | `Intl.Collator` : ignore la casse et les accents, ordre naturel des nombres (« item 9 » avant « item 10 »). |
| `number` | Numérique. Accepte les nombres et les chaînes écrites à la française (« 1 234,50 »). |
| `date` | Chronologique. Accepte `Date`, horodatage, chaîne ISO (`2026-11-26`, en heure locale) ou française (`26/11/2026`). |

Une colonne peut fournir `value` pour trier sur une autre valeur que `row[name]`, ou `compare` pour une comparaison entièrement personnalisée.

## Largeurs

- Chaque `<th>` reçoit sa largeur. Avec `autoTableWidth`, le tableau passe en `table-layout: fixed` et prend pour largeur la somme des colonnes : agrandir une colonne élargit le tableau au lieu de rétrécir les autres. Placez-le dans un conteneur `overflow-x-auto`.
- Le contenu des cellules ne doit pas dépasser : ajoutez `truncate` sur les `<td>`.
- Les colonnes `number` sont alignées à droite dans l'en-tête ; alignez les cellules de la même façon (`text-right`).

## Mémoriser les largeurs

```vue
<SocleHeadRow v-model:sort="sort" :columns="columns" storage-key="commandes-largeurs" />
```

Avec `storageKey`, le composant relit les largeurs enregistrées sous cette clé dès sa création (le premier rendu a déjà les bonnes largeurs) et les enregistre à chaque changement : à la fin d'un glisser (pas à chaque mouvement), à chaque touche, au double-clic. Si toutes les colonnes reviennent à leur largeur initiale, la clé est supprimée.

- La valeur est l'objet de `v-model:widths` en JSON (`{"client":260}`). Les largeurs enregistrées l'emportent sur la valeur initiale de `v-model:widths` ; vider ce modèle (`widths = {}`) efface donc aussi la mémoire.
- Les valeurs invalides sont ignorées à la lecture. La largeur d'une colonne absente de `columns` est gardée, sans effet : elle s'applique si la colonne arrive plus tard (chargée par une API, masquée un moment). Les largeurs restent bornées par `minWidth` / `maxWidth`.
- Choisissez une clé par tableau, préfixée par l'application si plusieurs partagent le domaine. Changer la clé relit les largeurs enregistrées sous la nouvelle ; s'il n'y en a pas, les colonnes reprennent leur largeur initiale.
- Sans `localStorage` (rendu serveur, stockage bloqué, quota dépassé), le redimensionnement marche, sans mémorisation. En rendu serveur, le premier rendu se fait avec les largeurs initiales.
- Pour un autre stockage (préférences en base, `sessionStorage`…), utilisez `v-model:widths` sans `storageKey`.

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `header` | `{ column, direction }` | Contenu d'un en-tête, à la place du libellé. `direction` vaut `'asc'`, `'desc'` ou `null`. |

## Accessibilité et clavier

- Les en-têtes triables sont des boutons ; la colonne triée porte `aria-sort` (`ascending` / `descending`).
- Chaque poignée est un séparateur focalisable (`role="separator"`, motif « window splitter » de l'APG) qui annonce la largeur courante.

| Touche (sur la poignée) | Action |
| --- | --- |
| `←` / `→` | Rétrécit / élargit la colonne de `step` pixels (`Maj` : ×5). |
| `Début` / `Fin` | Largeur minimale / maximale (`Fin` seulement si `maxWidth` est défini). |
| `Échap` | Pendant un glisser à la souris : annule et rend la largeur de départ. |

À la souris, un double-clic sur la poignée rend la largeur initiale de la colonne.

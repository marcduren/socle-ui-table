<!--
  SocleTable.vue
  Tableau complet : conteneur défilant, <table>, en-têtes (SocleHeadRow : tri et redimensionnement)
  et corps. Les lignes s'écrivent avec SocleRow et SocleCell, dans le slot par défaut.

  Prérequis : Vue >= 3.5 (defineModel, generics), Tailwind CSS v4.

  <SocleTable v-model:sort="sort" :columns="columns" caption="Commandes" storage-key="commandes">
    <SocleRow v-for="o in sortRows(orders, columns, sort)" :key="o.id">
      <SocleCell header>{{ o.ref }}</SocleCell>
      <SocleCell>{{ o.client }}</SocleCell>
      <SocleCell>{{ o.amount }}</SocleCell>   ← colonne 'number' : alignée à droite d'elle-même
    </SocleRow>
    <template #empty>Aucune commande.</template>
  </SocleTable>

  - Tri, largeurs, mémorisation : comme SocleHeadRow (mêmes props et v-model, transmis tels quels).
  - Comme SocleHeadRow, le composant ne trie pas les lignes : l'appelant les trie (sortRows()).
  - caption : titre du tableau, lu par les lecteurs d'écran (visible avec caption-visible).
  - Aspect : striped (une ligne sur deux teintée), stripedColumns (une colonne sur deux), hover (contour de la ligne survolée, actif par défaut),
             dense (cellules resserrées), lines (traits entre les cellules : 'horizontal' par défaut,
             'vertical', 'both' ou 'none').
  - Taille du texte : token --socle-table-font-size (défaut text-sm), sur :root ou sur le tableau :
      <SocleTable style="--socle-table-font-size: var(--text-xs)" … />
  - Teinte des lignes et colonnes alternées : token --socle-table-stripe-bg.
  - Slot empty : affiché sur toute la largeur quand le slot par défaut ne rend aucune ligne.
-->
<script setup lang="ts" generic="R">
import { Comment, Fragment, Text, computed, provide, type FunctionalComponent, type VNode } from 'vue'
import SocleHeadRow from './SocleHeadRow.vue'
import { TABLE_CONTEXT, type SortDirection, type TableColumn, type TableLines, type TableSort } from './table'

const props = withDefaults(
  defineProps<{
    columns: TableColumn<R>[]
    /** Titre du tableau (<caption>). Masqué à l'écran sauf avec captionVisible. */
    caption?: string
    /** Affiche le titre au-dessus du tableau. */
    captionVisible?: boolean
    /** Une ligne sur deux sur fond teinté. */
    striped?: boolean
    /** Une colonne sur deux sur fond teinté. */
    stripedColumns?: boolean
    /** Entoure la ligne survolée d'un contour. */
    hover?: boolean
    /** Cellules resserrées. */
    dense?: boolean
    /** Traits entre les cellules : horizontaux (entre les lignes), verticaux (entre les colonnes), les deux, ou aucun. */
    lines?: TableLines
    /** Passe le tableau en `table-layout: fixed`, avec pour largeur la somme des colonnes. */
    autoTableWidth?: boolean
    /** Pas du redimensionnement au clavier, en pixels (×5 avec Maj). */
    step?: number
    /** Clé localStorage où mémoriser les largeurs. Sans clé, rien n'est enregistré. */
    storageKey?: string
    labels?: Partial<{ resize: string }>
  }>(),
  { hover: true, lines: 'horizontal', autoTableWidth: true, step: 10 },
)

/** Tri courant : nom de la colonne et sens, ou null. */
const sort = defineModel<TableSort | null>('sort', { default: null })
/** Largeurs modifiées par l'utilisateur, par nom de colonne (en pixels). */
const widths = defineModel<Record<string, number>>('widths', { default: () => ({}) })

const slots = defineSlots<{
  /** Lignes du tableau : des SocleRow (ou des <tr>). */
  default?(): unknown
  /** Contenu d'un en-tête, à la place du libellé (transmis à SocleHeadRow). */
  header?(props: { column: TableColumn<R>; direction: SortDirection | null }): unknown
  /** Titre du tableau, à la place de la prop caption. */
  caption?(): unknown
  /** Affiché quand le tableau n'a aucune ligne. */
  empty?(): unknown
}>()

provide(TABLE_CONTEXT, {
  get columns() {
    return props.columns as TableColumn[]
  },
  get dense() {
    return props.dense
  },
  get lines() {
    return props.lines
  },
})

/** Un rendu sans ligne : rien, des commentaires (v-if), des fragments vides (v-for sur []). */
function isEmpty(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes == null || nodes === false
  return nodes.every((n: VNode | unknown) => {
    if (n == null || typeof n === 'boolean') return true
    if (typeof n !== 'object') return String(n).trim() === ''
    const v = n as VNode
    if (v.type === Comment) return true
    if (v.type === Text) return String(v.children ?? '').trim() === ''
    if (v.type === Fragment) return isEmpty(v.children)
    return false
  })
}

/**
  Affiche des vnodes déjà rendus. Le slot des lignes est appelé une seule fois par rendu,
  dans le template : son résultat sert à la fois à l'affichage et au test « aucune ligne ».
*/
const VNodes: FunctionalComponent<{ nodes: unknown }> = (p) => p.nodes as VNode[]
VNodes.props = ['nodes']

const hasCaption = computed(() => !!props.caption || !!slots.caption)

/*
  Traits posés depuis le tableau : ils valent pour les SocleRow comme pour des <tr> écrits à la main.
  Le trait sous les en-têtes reste toujours affiché.
*/
const linesClass = computed(() => {
  const h = props.lines === 'horizontal' || props.lines === 'both'
  const v = props.lines === 'vertical' || props.lines === 'both'
  return [
    h && '[&>tbody>tr:not(:last-child)]:border-b',
    v && '[&_:is(td,th):not(:last-child)]:border-e',
  ]
})
</script>

<template>
  <div class="overflow-x-auto rounded-socle border border-socle-border-subtle bg-socle-surface">
    <table
      class="border-collapse text-socle-table text-socle-text [&_:is(tr,td,th)]:border-socle-border-subtle"
      :class="linesClass"
    >
      <caption
        v-if="hasCaption"
        :class="
          captionVisible
            ? 'border-b border-socle-border-subtle px-3 py-2 text-left font-medium'
            : 'sr-only'
        "
      >
        <slot name="caption">{{ caption }}</slot>
      </caption>
      <!-- Le fond d'un <col> est peint sous celui des lignes et des cellules : sélection
           et fonds posés par l'appelant restent visibles. -->
      <colgroup v-if="stripedColumns">
        <col
          v-for="(column, i) in columns"
          :key="column.name"
          :class="i % 2 === 1 && 'bg-socle-table-stripe'"
        />
      </colgroup>
      <thead class="border-b border-socle-border-subtle bg-socle-surface-muted">
        <SocleHeadRow
          v-model:sort="sort"
          v-model:widths="widths"
          :columns="columns"
          :auto-table-width="autoTableWidth"
          :step="step"
          :storage-key="storageKey"
          :labels="labels"
        >
          <template v-if="$slots.header" #header="p">
            <slot name="header" v-bind="p" />
          </template>
        </SocleHeadRow>
      </thead>
      <tbody
        :class="[
          striped && '[&>tr:nth-child(even)]:bg-socle-table-stripe',
          // Couleur posée hors survol : sinon transition-colors (SocleRow) la ferait partir de celle du texte.
          hover && [
            '[&>tr]:outline-socle-table-hover-outline',
            '[&>tr:not([data-socle-empty]):hover]:outline-2 [&>tr:not([data-socle-empty]):hover]:-outline-offset-2',
          ],
        ]"
      >
        <template v-for="rows in [slots.default?.()]" :key="0">
          <VNodes :nodes="rows" />
          <tr v-if="slots.empty && isEmpty(rows)" data-socle-empty>
            <td :colspan="columns.length" class="px-3 py-6 text-center text-socle-text-subtle">
              <slot name="empty" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

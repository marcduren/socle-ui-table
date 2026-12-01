<!--
  SocleCell.vue
  Cellule du corps d'un tableau, dans un SocleRow : <td>, ou <th scope="row"> avec `header`.

  Prérequis : Vue >= 3.5, Tailwind CSS v4.

  <SocleRow>
    <SocleCell header>{{ o.ref }}</SocleCell>      ← en-tête de ligne, annoncé avec chaque cellule
    <SocleCell>{{ o.client }}</SocleCell>
    <SocleCell>{{ o.amount }}</SocleCell>          ← colonne 'number' : à droite, chiffres alignés
    <SocleCell :wrap="true">{{ o.note }}</SocleCell>
  </SocleRow>

  - Alignement : lu dans la colonne de même position dans SocleTable (type 'number' → à droite,
                 en chiffres tabulaires) ; `align` l'impose. Les colspan sont pris en compte.
  - Débordement : texte tronqué (« … ») par défaut, comme l'exige la largeur fixe des colonnes ;
                  `wrap` le laisse passer à la ligne.
  - Espacement : resserré si SocleTable a `dense`.
-->
<script setup lang="ts">
import { computed, inject, onMounted, onUpdated, ref } from 'vue'
import { TABLE_CONTEXT, type CellAlign } from './table'

const props = defineProps<{
  /** En-tête de ligne : <th scope="row"> au lieu de <td>. */
  header?: boolean
  /** Alignement horizontal. Par défaut : celui du type de la colonne. */
  align?: CellAlign
  /** Laisse le texte passer à la ligne au lieu de le tronquer. */
  wrap?: boolean
}>()

defineSlots<{
  default?(): unknown
}>()

const table = inject(TABLE_CONTEXT, null)

/* ---------- Colonne de la cellule ---------- */
const el = ref<HTMLTableCellElement | null>(null)
/** Position de la colonne : somme des colspan des cellules précédentes de la ligne. */
const position = ref<number | null>(null)

function locate() {
  let n = 0
  for (let c = el.value?.previousElementSibling; c; c = c.previousElementSibling) {
    if (c instanceof HTMLTableCellElement) n += c.colSpan
  }
  position.value = el.value ? n : null
}

// Avant le premier affichage : le recalcul déclenché ici a lieu avant que le navigateur ne peigne.
onMounted(locate)
onUpdated(locate)

const column = computed(() => (position.value === null ? undefined : table?.columns[position.value]))
const isNumber = computed(() => column.value?.type === 'number')

const alignClass = computed(() => {
  const a = props.align ?? (isNumber.value ? 'right' : 'left')
  return a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left'
})
</script>

<template>
  <component
    :is="header ? 'th' : 'td'"
    ref="el"
    :scope="header ? 'row' : undefined"
    class="px-3 align-middle"
    :class="[
      table?.dense ? 'py-1' : 'py-2',
      wrap ? 'break-words' : 'truncate',
      header ? 'font-medium' : '',
      isNumber && 'tabular-nums',
      alignClass,
    ]"
  >
    <slot />
  </component>
</template>

<!--
  SocleRow.vue
  Ligne du corps d'un tableau : un <tr> aux bordures et teintes de SocleTable.
  Contient des SocleCell, une par colonne.

  Prérequis : Vue >= 3.5, Tailwind CSS v4.

  <SocleRow v-for="o in rows" :key="o.id" :selected="o.id === selectedId">
    <SocleCell>{{ o.ref }}</SocleCell>
    …
  </SocleRow>

  - selected : teinte la ligne avec l'accent (signal visuel seulement : l'état sélectionné
               doit aussi se lire dans la ligne, par une case cochée par exemple).
  - Les attributs et écouteurs (@click, class, data-*…) passent sur le <tr>.
-->
<script setup lang="ts">
import { inject } from 'vue'
import { TABLE_CONTEXT } from './table'

defineProps<{
  /** Teinte la ligne avec la couleur d'accent. */
  selected?: boolean
}>()

defineSlots<{
  /** Cellules de la ligne : des SocleCell (ou des <td>). */
  default?(): unknown
}>()

/** Dans SocleTable, les traits viennent du tableau (prop lines) ; seule, la ligne garde son trait bas. */
const table = inject(TABLE_CONTEXT, null)
</script>

<template>
  <tr
    class="transition-colors motion-reduce:transition-none"
    :class="[
      !table && 'border-b border-socle-border-subtle last:border-0',
      selected && 'bg-socle-accent/10! hover:bg-socle-accent/15!',
    ]"
    :data-selected="selected || undefined"
  >
    <slot />
  </tr>
</template>

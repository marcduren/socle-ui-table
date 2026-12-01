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
defineProps<{
  /** Teinte la ligne avec la couleur d'accent. */
  selected?: boolean
}>()

defineSlots<{
  /** Cellules de la ligne : des SocleCell (ou des <td>). */
  default?(): unknown
}>()
</script>

<template>
  <tr
    class="border-b border-socle-border-subtle transition-colors last:border-0 motion-reduce:transition-none"
    :class="selected && 'bg-socle-accent/10! hover:bg-socle-accent/15!'"
    :data-selected="selected || undefined"
  >
    <slot />
  </tr>
</template>

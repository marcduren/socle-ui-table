<!--
  SocleHeadRow.vue
  Ligne d'en-têtes d'un tableau, à placer entre <thead> et </thead> : colonnes redimensionnables
  (souris, tactile, clavier) et triables. Chaque colonne a un nom, un libellé, un type (string, date, number) et une largeur.

  Prérequis : Vue >= 3.5 (defineModel, generics), Tailwind CSS v4.

  <table>
    <thead>
      <SocleHeadRow v-model:sort="sort" v-model:widths="widths" :columns="columns" />
    </thead>
    <tbody>
      <tr v-for="row in sortRows(orders, columns, sort)" :key="row.id">…</tr>
    </tbody>
  </table>

  - Largeurs : posées sur les <th> ; le tableau passe en `table-layout: fixed` et prend pour
               largeur la somme des colonnes (désactivable avec :auto-table-width="false").
               Placer le tableau dans un conteneur `overflow-x-auto`.
  - Redimensionner : glisser le bord droit d'un en-tête ; double-clic = largeur initiale ;
                     au clavier, ← / → sur la poignée (Maj = pas ×5), Début / Fin = min / max.
  - Mémoriser : storage-key="commandes" enregistre les largeurs dans localStorage et les relit
                au montage (écrites à la fin d'un glisser, pas à chaque mouvement).
  - Trier : clic sur l'en-tête d'une colonne `sortable` → croissant, décroissant, sans tri.

  Le composant ne trie pas les lignes : il met à jour v-model:sort ({ name, direction }),
  et l'appelant trie ses données, avec sortRows() (socle-ui-table) ou sa propre fonction.

-->
<script setup lang="ts" generic="R">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch, watchEffect } from 'vue'
import {
  DEFAULT_COLUMN_MIN_WIDTH,
  DEFAULT_COLUMN_WIDTH,
  type SortDirection,
  type TableColumn,
  type TableSort,
} from './table'

interface Labels {
  /** Nom accessible de la poignée, suivi du libellé de la colonne. */
  resize: string
}

const defaultLabels: Labels = {
  resize: 'Redimensionner la colonne',
}

const props = withDefaults(
  defineProps<{
    columns: TableColumn<R>[]
    /** Passe le tableau en `table-layout: fixed`, avec pour largeur la somme des colonnes. */
    autoTableWidth?: boolean
    /** Pas du redimensionnement au clavier, en pixels (×5 avec Maj). */
    step?: number
    /** Clé localStorage où mémoriser les largeurs. Sans clé, rien n'est enregistré. */
    storageKey?: string
    labels?: Partial<Labels>
  }>(),
  { autoTableWidth: true, step: 10 },
)

/** Tri courant : nom de la colonne et sens, ou null. */
const sort = defineModel<TableSort | null>('sort', { default: null })
/** Largeurs modifiées par l'utilisateur, par nom de colonne (en pixels). */
const widths = defineModel<Record<string, number>>('widths', { default: () => ({}) })

defineSlots<{
  /** Contenu d'un en-tête, à la place du libellé. */
  header?(props: { column: TableColumn<R>; direction: SortDirection | null }): unknown
}>()

const L = computed<Labels>(() => ({ ...defaultLabels, ...props.labels }))

/* ---------- Identifiants ---------- */
const uid = useId()
const labelId = (i: number) => `${uid}-label-${i}`

/* ---------- Largeurs ---------- */
const minOf = (c: TableColumn<R>) => c.minWidth ?? DEFAULT_COLUMN_MIN_WIDTH
const maxOf = (c: TableColumn<R>) => c.maxWidth ?? Infinity

function clamp(c: TableColumn<R>, w: number) {
  return Math.round(Math.min(Math.max(w, minOf(c)), maxOf(c)))
}

function widthOf(c: TableColumn<R>) {
  return clamp(c, widths.value[c.name] ?? c.width ?? DEFAULT_COLUMN_WIDTH)
}

function setWidth(c: TableColumn<R>, w: number) {
  const next = clamp(c, w)
  if (next !== widths.value[c.name]) widths.value = { ...widths.value, [c.name]: next }
}

/** Maximum annoncé pour la poignée : sans aria-valuemax, il vaut 100, et la largeur serait plafonnée à cette valeur. */
const ariaMaxOf = (c: TableColumn<R>) => c.maxWidth ?? Math.max(widthOf(c), 2000)

/** Revient à la largeur initiale de la colonne. */
function resetWidth(c: TableColumn<R>) {
  if (!(c.name in widths.value)) return
  const { [c.name]: _, ...rest } = widths.value
  widths.value = rest
}

/* ---------- Mémorisation (localStorage) ---------- */
/** Lit les largeurs enregistrées ; ignore les valeurs invalides. Les colonnes inconnues sont gardées, sans effet :
 *  elles peuvent arriver plus tard (chargées par une API, masquées pour l'instant). */
function loadWidths(key: string): Record<string, number> | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null
    const out: Record<string, number> = {}
    for (const [name, w] of Object.entries(data)) {
      if (typeof w === 'number' && Number.isFinite(w)) out[name] = w
    }
    return out
  } catch {
    // localStorage indisponible (SSR, navigation privée, stockage bloqué) ou JSON invalide.
    return null
  }
}

function saveWidths(key: string, value: Record<string, number>) {
  try {
    if (Object.keys(value).length === 0) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota dépassé ou stockage bloqué : la largeur reste appliquée, sans être mémorisée.
  }
}

// Lecture dès la création (et à chaque changement de clé) : le premier rendu a déjà les bonnes largeurs.
// À la création, sans rien d'enregistré, la valeur initiale du v-model est gardée ; à un changement de clé,
// les largeurs présentes sont celles de l'ancienne : on revient aux largeurs initiales des colonnes.
watch(
  () => props.storageKey,
  (key, oldKey) => {
    if (!key) return
    const stored = loadWidths(key)
    if (stored) widths.value = stored
    else if (oldKey) widths.value = {}
  },
  { immediate: true },
)

/* ---------- Largeur du tableau ---------- */
const row = ref<HTMLTableRowElement | null>(null)
const table = ref<HTMLTableElement | null>(null)
let initialTableStyle: { tableLayout: string; width: string } | null = null

const totalWidth = computed(() => props.columns.reduce((sum, c) => sum + widthOf(c), 0))

onMounted(() => {
  table.value = row.value?.closest('table') ?? null
  if (table.value) {
    initialTableStyle = { tableLayout: table.value.style.tableLayout, width: table.value.style.width }
  }
})

watchEffect(() => {
  const t = table.value
  if (!t || !initialTableStyle) return
  if (props.autoTableWidth) {
    t.style.tableLayout = 'fixed'
    t.style.width = `${totalWidth.value}px`
  } else {
    Object.assign(t.style, initialTableStyle)
  }
})

/* ---------- Redimensionnement à la souris / au doigt ---------- */
const resizing = ref<string | null>(null)
/** État du glisser ; `startWidths` permet à Échap de rendre le v-model tel qu'il était. */
let drag: { startX: number; startWidth: number; startWidths: Record<string, number>; sign: 1 | -1 } | null = null

function onResizeStart(e: PointerEvent, c: TableColumn<R>) {
  if (e.button !== 0) return
  e.preventDefault()
  const handle = e.currentTarget as HTMLElement
  handle.setPointerCapture(e.pointerId)
  handle.focus()
  // En écriture de droite à gauche, la poignée est sur le bord gauche : le sens s'inverse.
  const sign = getComputedStyle(handle).direction === 'rtl' ? -1 : 1
  drag = { startX: e.clientX, startWidth: widthOf(c), startWidths: widths.value, sign }
  resizing.value = c.name
  document.documentElement.classList.add('socle-table-resizing')
}

function onResizeMove(e: PointerEvent, c: TableColumn<R>) {
  if (!drag || resizing.value !== c.name) return
  setWidth(c, drag.startWidth + drag.sign * (e.clientX - drag.startX))
}

function onResizeEnd(e: PointerEvent) {
  const handle = e.currentTarget as HTMLElement
  if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId)
  stopResize()
}

function stopResize() {
  drag = null
  resizing.value = null
  document.documentElement.classList.remove('socle-table-resizing')
}

/* ---------- Redimensionnement au clavier ---------- */
function onResizeKeydown(e: KeyboardEvent, c: TableColumn<R>) {
  const step = e.shiftKey ? props.step * 5 : props.step
  const rtl = getComputedStyle(e.currentTarget as HTMLElement).direction === 'rtl'
  const grow = rtl ? 'ArrowLeft' : 'ArrowRight'
  switch (e.key) {
    case 'ArrowLeft':
    case 'ArrowRight':
      setWidth(c, widthOf(c) + (e.key === grow ? step : -step))
      break
    case 'Home':
      setWidth(c, minOf(c))
      break
    case 'End':
      if (c.maxWidth === undefined) return
      setWidth(c, c.maxWidth)
      break
    case 'Escape':
      // Pendant un glisser : annule, et rend v-model:widths tel qu'il était (sans entrée ajoutée).
      if (!drag) return
      widths.value = drag.startWidths
      stopResize()
      break
    default:
      return
  }
  e.preventDefault()
}

// Écriture à chaque changement, sauf pendant un glisser : une seule fois, au relâchement.
watch(
  [widths, resizing],
  () => {
    if (props.storageKey && !resizing.value) saveWidths(props.storageKey, widths.value)
  },
  { deep: true },
)

onBeforeUnmount(() => {
  stopResize()
  if (table.value && initialTableStyle) Object.assign(table.value.style, initialTableStyle)
})

/* ---------- Tri ---------- */
function directionOf(c: TableColumn<R>): SortDirection | null {
  return sort.value?.name === c.name ? sort.value.direction : null
}

/** Croissant → décroissant → sans tri. */
function toggleSort(c: TableColumn<R>) {
  const d = directionOf(c)
  sort.value = d === null ? { name: c.name, direction: 'asc' } : d === 'asc' ? { name: c.name, direction: 'desc' } : null
}

function ariaSort(c: TableColumn<R>) {
  const d = directionOf(c)
  return d === 'asc' ? 'ascending' : d === 'desc' ? 'descending' : undefined
}
</script>

<template>
  <tr ref="row">
    <!-- aria-labelledby : sans lui, la largeur annoncée par la poignée s'ajouterait au nom de l'en-tête. -->
    <th
      v-for="(col, i) in columns"
      :key="col.name"
      scope="col"
      :aria-labelledby="labelId(i)"
      :aria-sort="ariaSort(col)"
      class="relative px-3 py-2 align-middle text-socle-table font-medium text-socle-text-muted"
      :class="col.type === 'number' ? 'text-right' : 'text-left'"
      :style="{ width: `${widthOf(col)}px` }"
    >
      <button
        v-if="col.sortable"
        type="button"
        class="group/sort -mx-1 flex w-[calc(100%+0.5rem)] min-w-0 cursor-pointer items-center gap-1 rounded-socle-sm px-1 outline-none hover:text-socle-text focus-visible:ring-2 focus-visible:ring-socle-accent/50"
        :class="col.type === 'number' ? 'flex-row-reverse' : ''"
        @click="toggleSort(col)"
      >
        <span :id="labelId(i)" class="min-w-0 truncate">
          <slot name="header" :column="col" :direction="directionOf(col)">{{ col.label }}</slot>
        </span>
        <!-- Croissant / décroissant / triable (visible au survol et au focus) -->
        <svg
          class="size-4 shrink-0"
          :class="
            directionOf(col)
              ? 'text-socle-accent'
              : 'text-socle-placeholder opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100'
          "
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path v-if="directionOf(col) === 'asc'" d="M10 15.5v-11m-4.5 4.5L10 4.5 14.5 9" />
          <path v-else-if="directionOf(col) === 'desc'" d="M10 4.5v11m-4.5-4.5 4.5 4.5 4.5-4.5" />
          <path v-else d="m6.5 8 3.5-3.5L13.5 8m-7 4 3.5 3.5 3.5-3.5" />
        </svg>
      </button>

      <span v-else :id="labelId(i)" class="block truncate">
        <slot name="header" :column="col" :direction="null">{{ col.label }}</slot>
      </span>

      <!-- Poignée : bord droit de l'en-tête (motif « window splitter » de l'APG). À cheval sur deux colonnes,
           sauf la dernière, qui ferait défiler le conteneur en dépassant du tableau. -->
      <span
        v-if="col.resizable !== false"
        role="separator"
        aria-orientation="vertical"
        tabindex="0"
        :aria-label="`${L.resize} « ${col.label} »`"
        :aria-valuenow="widthOf(col)"
        :aria-valuemin="minOf(col)"
        :aria-valuemax="ariaMaxOf(col)"
        :aria-valuetext="`${widthOf(col)} px`"
        class="group/resize absolute inset-y-0 z-10 w-3 cursor-col-resize touch-none select-none outline-none"
        :class="i === columns.length - 1 ? 'end-0' : '-end-1.5'"
        @pointerdown="onResizeStart($event, col)"
        @pointermove="onResizeMove($event, col)"
        @pointerup="onResizeEnd"
        @pointercancel="onResizeEnd"
        @keydown="onResizeKeydown($event, col)"
        @dblclick="resetWidth(col)"
      >
        <span
          class="absolute inset-y-1.5 w-0.5 rounded-full transition-colors motion-reduce:transition-none"
          :class="[
            i === columns.length - 1 ? 'end-0' : 'left-1/2 -translate-x-1/2',
            resizing === col.name
              ? 'bg-socle-accent'
              : 'bg-socle-border-subtle group-hover/resize:bg-socle-border-strong group-focus-visible/resize:bg-socle-accent',
          ]"
        />
      </span>
    </th>
  </tr>
</template>

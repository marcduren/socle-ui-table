<script setup lang="ts">
/*
  Démo de socle-ui-table : un tableau de commandes avec tri, redimensionnement des colonnes
  (mémorisé dans localStorage), recherche (filterRows : plusieurs mots, dates et montants),
  total (sumColumn), export CSV (downloadCsv), sélection de lignes et réglages d'apparence. Les champs viennent de socle-ui.
*/
import { computed, ref, watchEffect } from 'vue'
import { SocleInput, SocleSelect } from 'socle-ui'
import {
  SocleCell,
  SocleRow,
  SocleTable,
  downloadCsv,
  filterRows,
  sortRows,
  sumColumn,
  type TableColumn,
  type TableLines,
  type TableSort,
} from 'socle-ui-table'

/** Cadre du bloc de démo. */
const card = 'rounded-socle-lg border border-socle-border-subtle bg-socle-surface p-6 shadow-sm'

/* ---------- Thème clair / sombre, mémorisé ---------- */
const dark = ref(localStorage.getItem('socle-table-demo-theme') === 'dark')
watchEffect(() => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  localStorage.setItem('socle-table-demo-theme', dark.value ? 'dark' : 'light')
})

interface Order {
  id: number
  ref: string
  client: string
  date: string
  amount: number | null
  note: string
}

const orders: Order[] = [
  { id: 1, ref: 'CMD-2026-0042', client: 'Boulangerie Martin', date: '2026-11-24', amount: 1250.5, note: 'Livraison avant 7 h, entrée de service rue des Lilas' },
  { id: 2, ref: 'CMD-2026-0007', client: 'Élise Dupont', date: '2026-02-03', amount: 89.9, note: '' },
  { id: 3, ref: 'CMD-2026-0118', client: 'atelier Zébulon', date: '2026-07-14', amount: 12000, note: 'Paiement en trois fois' },
  { id: 4, ref: 'CMD-2026-0009', client: 'Café du Port', date: '2025-12-31', amount: null, note: 'Devis en attente' },
  { id: 5, ref: 'CMD-2026-0100', client: 'Éditions Lumière', date: '2026-09-01', amount: 430, note: '' },
]

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })
const amountFormat = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

const columns: TableColumn<Order>[] = [
  { name: 'select', label: 'Sélection', width: 48, minWidth: 48, resizable: false },
  { name: 'ref', label: 'Référence', type: 'string', sortable: true, width: 150 },
  { name: 'client', label: 'Client', type: 'string', sortable: true, width: 220, minWidth: 100 },
  { name: 'date', label: 'Date', type: 'date', sortable: true, width: 120 },
  {
    name: 'amount',
    label: 'Montant',
    type: 'number',
    sortable: true,
    width: 130,
    // La recherche trouve aussi le montant tel qu'affiché (« 1 250,50 € »).
    searchText: (o) => (o.amount === null ? '' : amountFormat.format(o.amount)),
  },
  { name: 'note', label: 'Remarque', width: 220 },
]

const sort = ref<TableSort | null>({ name: 'date', direction: 'desc' })
const widths = ref<Record<string, number>>({})
const query = ref('')
const striped = ref(false)
const stripedColumns = ref(false)
const dense = ref(false)
const lines = ref<TableLines>('horizontal')
const lineOptions = [
  { value: 'horizontal', label: 'Horizontaux (défaut)' },
  { value: 'vertical', label: 'Verticaux' },
  { value: 'both', label: 'Horizontaux et verticaux' },
  { value: 'none', label: 'Aucun' },
]
const wrapNotes = ref(false)
const selected = ref(new Set<number>([3]))

/* Taille du texte : le token --socle-table-font-size, posé sur ce seul tableau. */
const fontSizes = [
  { value: 'xs', label: 'Petite (text-xs)' },
  { value: 'sm', label: 'Normale (text-sm, défaut)' },
  { value: 'base', label: 'Grande (text-base)' },
]
const fontSize = ref<string | null>('sm')
const tableStyle = computed(() =>
  fontSize.value && fontSize.value !== 'sm'
    ? { '--socle-table-font-size': `var(--text-${fontSize.value})` }
    : undefined,
)

/* Filtrer, puis trier ; le total suit la recherche. */
const filtered = computed(() => filterRows(orders, columns, query.value, ['ref', 'client', 'date', 'amount', 'note']))
const rows = computed(() => sortRows(filtered.value, columns, sort.value))
const total = computed(() => sumColumn(filtered.value, columns, 'amount'))

/* Export : les lignes affichées (filtrées et triées), sans la colonne de sélection. */
const exportColumns = ['ref', 'client', 'date', 'amount', 'note']
const exporter = () => downloadCsv(rows.value, columns, 'commandes.csv', { columnNames: exportColumns })

function toggle(id: number) {
  const next = new Set(selected.value)
  if (!next.delete(id)) next.add(id)
  selected.value = next
}

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return dateFormat.format(new Date(y!, m! - 1, d))
}
</script>

<template>
  <main class="mx-auto max-w-5xl space-y-6 p-6">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold">socle-ui-table</h1>
        <p class="mt-1 max-w-2xl text-sm text-socle-text-muted">
          Cliquez sur un en-tête pour trier ; faites glisser le bord droit d'un en-tête pour redimensionner la
          colonne (double-clic : largeur initiale). Au clavier : Tab jusqu'à la poignée, puis ← / →.
        </p>
      </div>
      <div class="flex items-center gap-4 text-sm">
        <a class="text-socle-accent-text hover:underline" href="https://github.com/marcduren/socle-ui-table#readme">
          Documentation
        </a>
        <button type="button" class="socle-button" :aria-pressed="dark" @click="dark = !dark">Thème sombre</button>
      </div>
    </header>

    <section :class="card">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div class="flex flex-wrap items-end gap-4">
          <div class="w-80">
            <SocleInput
              v-model="query"
              type="search"
              label="Filtrer"
              placeholder="Référence, client, date, montant, remarque"
              hint="filterRows() : plusieurs mots, accents ignorés (« elise 2026 », « novembre », « 1 250,50 »)"
            />
          </div>
          <div class="w-60">
            <SocleSelect v-model="fontSize" label="Taille du texte" :options="fontSizes" hint="--socle-table-font-size" />
          </div>
          <div class="w-60">
            <SocleSelect v-model="lines" label="Traits" :options="lineOptions" hint="prop lines" />
          </div>
        </div>
        <div class="flex flex-wrap gap-x-5 gap-y-2 text-sm text-socle-text-muted">
          <label class="flex items-center gap-2">
            <input v-model="striped" type="checkbox" class="size-4 accent-socle-accent" />
            Lignes alternées
          </label>
          <label class="flex items-center gap-2">
            <input v-model="stripedColumns" type="checkbox" class="size-4 accent-socle-accent" />
            Colonnes alternées
          </label>
          <label class="flex items-center gap-2">
            <input v-model="dense" type="checkbox" class="size-4 accent-socle-accent" />
            Resserré
          </label>
          <label class="flex items-center gap-2">
            <input v-model="wrapNotes" type="checkbox" class="size-4 accent-socle-accent" />
            Remarques sur plusieurs lignes
          </label>
          <button type="button" class="socle-button" :disabled="rows.length === 0" @click="exporter">
            Exporter en CSV
          </button>
        </div>
      </div>

      <SocleTable
        v-model:sort="sort"
        v-model:widths="widths"
        :columns="columns"
        :striped="striped"
        :striped-columns="stripedColumns"
        :dense="dense"
        :lines="lines"
        :style="tableStyle"
        caption="Commandes"
        storage-key="socle-table-demo-widths"
      >
        <template #header="{ column }">
          <span v-if="column.name === 'select'" class="sr-only">{{ column.label }}</span>
          <template v-else>{{ column.label }}</template>
        </template>

        <SocleRow v-for="o in rows" :key="o.id" :selected="selected.has(o.id)">
          <SocleCell align="center">
            <input
              type="checkbox"
              class="size-4 align-middle accent-socle-accent"
              :checked="selected.has(o.id)"
              :aria-label="`Sélectionner ${o.ref}`"
              @change="toggle(o.id)"
            />
          </SocleCell>
          <SocleCell header class="font-mono text-xs">{{ o.ref }}</SocleCell>
          <SocleCell>{{ o.client }}</SocleCell>
          <SocleCell>{{ formatDate(o.date) }}</SocleCell>
          <SocleCell>{{ o.amount === null ? '—' : amountFormat.format(o.amount) }}</SocleCell>
          <SocleCell :wrap="wrapNotes" class="text-socle-text-subtle">{{ o.note || '—' }}</SocleCell>
        </SocleRow>

        <template #empty>Aucune commande ne correspond à « {{ query }} ».</template>
      </SocleTable>

      <p class="mt-2 flex justify-between gap-4 text-sm text-socle-text-muted" aria-live="polite">
        <span>{{ filtered.length }} commande{{ filtered.length > 1 ? 's' : '' }} sur {{ orders.length }}</span>
        <span>
          Total <span class="text-socle-text-subtle">(sumColumn)</span> :
          <strong class="font-medium tabular-nums text-socle-text">{{ amountFormat.format(total) }}</strong>
        </span>
      </p>

      <div class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <h2 class="mb-1.5 font-medium text-socle-text-muted">v-model:sort</h2>
          <pre class="overflow-x-auto rounded-socle bg-slate-900 p-3 text-xs text-slate-100 ring-1 ring-socle-border-subtle">{{ JSON.stringify(sort) }}</pre>
        </div>
        <div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <h2 class="font-medium text-socle-text-muted">v-model:widths <span class="font-normal text-socle-text-subtle">(mémorisé dans localStorage)</span></h2>
            <button
              type="button"
              class="cursor-pointer rounded-socle-sm px-1.5 text-xs text-socle-accent-text hover:underline disabled:cursor-default disabled:text-socle-text-subtle disabled:no-underline"
              :disabled="Object.keys(widths).length === 0"
              @click="widths = {}"
            >
              Réinitialiser
            </button>
          </div>
          <pre class="overflow-x-auto rounded-socle bg-slate-900 p-3 text-xs text-slate-100 ring-1 ring-socle-border-subtle">{{ JSON.stringify(widths) }}</pre>
        </div>
      </div>
    </section>
  </main>
</template>

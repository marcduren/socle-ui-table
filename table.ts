/*
  table.ts — types et tri des tableaux, utilisés avec SocleHeadRow et SocleTable.

  Le composant affiche les en-têtes et met à jour l'état du tri (v-model:sort) ;
  c'est l'appelant qui trie ses lignes, avec sortRows() ou sa propre fonction.
  Le `name` de chaque colonne fait le lien entre les deux.
  exportCsv() et downloadCsv() écrivent les lignes (déjà filtrées et triées) dans un fichier CSV.
*/

import type { InjectionKey } from 'vue'

/** Type des valeurs d'une colonne : détermine l'ordre de tri et l'alignement. */
export type ColumnType = 'string' | 'date' | 'number'

export type SortDirection = 'asc' | 'desc'

/** État du tri : colonne (par son `name`) et sens. `null` = pas de tri. */
export interface TableSort {
  name: string
  direction: SortDirection
}

export interface TableColumn<R = any> {
  /** Identifiant de la colonne, transmis au tri. Par défaut, sortRows() lit `row[name]`. */
  name: string
  /** Libellé affiché dans l'en-tête. */
  label: string
  /** Type des valeurs (défaut : 'string'). Les colonnes 'number' sont alignées à droite. */
  type?: ColumnType
  /** La colonne peut être triée par un clic sur son en-tête. */
  sortable?: boolean
  /** Largeur initiale en pixels (défaut : 160). */
  width?: number
  /** Largeur minimale en pixels (défaut : 80, de quoi garder « Abc… » et la flèche de tri lisibles). */
  minWidth?: number
  /** Largeur maximale en pixels (pas de limite par défaut). */
  maxWidth?: number
  /** La colonne peut être redimensionnée (défaut : true). */
  resizable?: boolean
  /** Valeur de la colonne, si elle n'est pas `row[name]` : utilisée par le tri, la recherche et le total. */
  value?: (row: R) => unknown
  /**
   * Texte cherché par filterRows(), à la place de celui déduit de la valeur et du type.
   * Utile quand la cellule affiche autre chose que la valeur brute (montant en euros, libellé d'un code…).
   */
  searchText?: (row: R) => string | null | undefined
  /**
   * Valeur écrite par exportCsv() à la place de celle déduite de la valeur et du type.
   * Utile quand le fichier doit contenir autre chose que la valeur brute (libellé d'un code, montant avec devise…).
   */
  exportText?: (row: R) => string | number | null | undefined
  /** Comparaison personnalisée, à la place de celle du type (ordre croissant). */
  compare?: (a: R, b: R) => number
}

/** Alignement horizontal d'une cellule. */
export type CellAlign = 'left' | 'center' | 'right'

export const DEFAULT_COLUMN_WIDTH = 160
export const DEFAULT_COLUMN_MIN_WIDTH = 80

/** Valeur vide : placée en fin de liste, quel que soit le sens du tri. */
function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))
}

/** Jour en heure locale (ms), ou NaN s'il n'existe pas : `new Date()` reporterait le 31 février au 3 mars. */
function localDay(y: number, m: number, d: number): number {
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date.getTime() : NaN
}

/**
 * Date → nombre (ms). Accepte un objet Date, un horodatage, une chaîne ISO
 * (« 2026-11-26 », « 2026-11-26T10:00 ») ou française (« 26/11/2026 »).
 * Les dates sans heure sont lues en heure locale, comme dans SocleDatePicker.
 * Une date qui n'existe pas (« 2026-02-31 », « 0000-00-00 » de MySQL) donne NaN.
 */
export function toTime(v: unknown): number {
  if (v instanceof Date) return v.getTime()
  if (typeof v === 'number') return v
  if (typeof v !== 'string') return NaN
  const s = v.trim()
  let m = /^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/.exec(s)
  if (m) {
    const day = localDay(+m[1]!, +m[2]!, +m[3]!)
    // Avec une heure, le jour est seulement vérifié : Date.parse() lit le tout.
    return Number.isNaN(day) || m[0] === s ? day : Date.parse(s)
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)
  if (m) return localDay(+m[3]!, +m[2]!, +m[1]!)
  return Date.parse(s)
}

/** Nombre, y compris écrit à la française (« 1 234,50 »). */
export function toNumber(v: unknown): number {
  if (typeof v === 'number') return v
  if (typeof v !== 'string') return NaN
  const s = v.replace(/[\s  ]/g, '').replace(',', '.')
  return s === '' ? NaN : Number(s)
}

/**
 * Trie les lignes selon l'état du tri. Renvoie un nouveau tableau (l'original n'est pas modifié).
 * Le tri est stable ; les valeurs vides vont toujours en fin de liste.
 *
 *   const rows = computed(() => sortRows(orders.value, columns, sort.value))
 */
export function sortRows<R>(
  rows: readonly R[],
  columns: readonly TableColumn<R>[],
  sort: TableSort | null | undefined,
  locale = 'fr-FR',
): R[] {
  const copy = rows.slice()
  if (!sort) return copy
  const column = columns.find((c) => c.name === sort.name)
  if (!column) return copy
  const dir = sort.direction === 'desc' ? -1 : 1

  if (column.compare) {
    const compare = column.compare
    return copy.sort((a, b) => dir * compare(a, b))
  }

  const read = column.value ?? ((row: R) => (row as Record<string, unknown>)[column.name])
  const type = column.type ?? 'string'
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })

  // Les clés sont calculées une fois par ligne, pas à chaque comparaison.
  const keyed = copy.map((row) => {
    const raw = read(row)
    const key = type === 'number' ? toNumber(raw) : type === 'date' ? toTime(raw) : raw
    return { row, key }
  })

  keyed.sort((a, b) => {
    const ea = isEmpty(a.key)
    const eb = isEmpty(b.key)
    if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1
    const c =
      type === 'string' ? collator.compare(String(a.key), String(b.key)) : (a.key as number) - (b.key as number)
    return dir * c
  })

  return keyed.map((k) => k.row)
}

/**
 * Texte comparable : sans casse, sans accents (« É » → « e »), ligatures dépliées (« œ » → « oe »),
 * apostrophes typographiques ramenées à « ' » et blancs (espaces insécables compris) réduits à une espace.
 */
function normalizeText(v: string, locale: string): string {
  return v
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase(locale)
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[’‘ʼ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Découpe une recherche en termes : les mots, les expressions entre guillemets
 * ("rue des Lilas" ou « rue des Lilas ») et les nombres à milliers espacés (« 12 000 », « 1 250,5 »),
 * gardés d'un seul tenant.
 */
function searchTerms(query: string, locale: string): string[] {
  const terms: string[] = []
  for (const m of normalizeText(query, locale).matchAll(/"([^"]*)"?|«([^»]*)»?|(?<!\S)(\d{1,3}(?: \d{3})+(?:[,.]\d+)?)(?!\S)|(\S+)/g)) {
    const t = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').trim()
    if (t) terms.push(t)
  }
  return terms
}

/**
 * Formes d'une valeur sous lesquelles la recherche la trouve : le texte brut, et pour les colonnes
 * 'number' et 'date', les écritures courantes dans la langue (« 1 250,5 », « 1250,5 » ;
 * « 24/11/2026 », « 24 novembre 2026 »).
 */
function searchForms(raw: unknown, type: ColumnType, fmt: Formatters): string[] {
  if (raw == null || raw === '') return []
  const forms = raw instanceof Date ? [] : [String(raw)]
  if (type === 'number') {
    const n = toNumber(raw)
    if (Number.isFinite(n)) forms.push(fmt.number.format(n), fmt.numberPlain.format(n))
  } else if (type === 'date') {
    const t = toTime(raw)
    if (Number.isFinite(t)) forms.push(fmt.dateShort.format(t), fmt.dateLong.format(t))
  }
  return forms
}

interface Formatters {
  number: Intl.NumberFormat
  numberPlain: Intl.NumberFormat
  dateShort: Intl.DateTimeFormat
  dateLong: Intl.DateTimeFormat
}

/**
 * Filtre les lignes selon un texte de recherche. Renvoie un nouveau tableau.
 *
 * - Chaque mot doit se trouver dans l'une des colonnes cherchées (« dupont 2026 » : les deux mots,
 *   éventuellement dans deux colonnes différentes) ; une expression entre guillemets reste entière.
 * - Casse, accents, ligatures et types d'espaces sont ignorés.
 * - Les colonnes 'number' et 'date' se trouvent aussi sous leur forme écrite (« 1 250,5 », « 24/11/2026 »,
 *   « novembre ») ; `searchText` remplace ce texte par celui de la cellule.
 * - Cherche dans les colonnes `columnNames`, ou dans toutes si la liste est absente ou vide.
 */
export function filterRows<R>(
  rows: readonly R[],
  columns: readonly TableColumn<R>[],
  query: string,
  columnNames?: readonly string[],
  locale = 'fr-FR',
): R[] {
  const terms = searchTerms(query, locale)
  if (terms.length === 0) return rows.slice()

  const targets = columnNames?.length ? columns.filter((c) => columnNames.includes(c.name)) : columns
  const fmt: Formatters = {
    number: new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }),
    numberPlain: new Intl.NumberFormat(locale, { maximumFractionDigits: 20, useGrouping: false }),
    dateShort: new Intl.DateTimeFormat(locale, { dateStyle: 'short' }),
    dateLong: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }),
  }

  // Texte de chaque colonne cherchée, réuni en un seul : un mot peut se trouver dans n'importe laquelle.
  // Les formes sont séparées par un caractère qu'aucun terme ne contient : pas de correspondance à cheval.
  const haystack = (row: R) =>
    targets
      .flatMap((col) => {
        if (col.searchText) return [col.searchText(row) ?? '']
        const raw = col.value ? col.value(row) : (row as Record<string, unknown>)[col.name]
        return searchForms(raw, col.type ?? 'string', fmt)
      })
      .map((t) => normalizeText(t, locale))
      .join('\u0000')

  return rows.filter((row) => {
    const text = haystack(row)
    return terms.every((t) => text.includes(t))
  })
}

/**
 * Calcule la somme numérique des valeurs d'une colonne sur les lignes fournies.
 * Ignore les valeurs vides ou non numériques.
 */
export function sumColumn<R>(
  rows: readonly R[],
  columns: readonly TableColumn<R>[],
  columnName: string,
): number {
  const column = columns.find((c) => c.name === columnName)
  if (!column) return 0

  const read = column.value ?? ((row: R) => (row as Record<string, unknown>)[column.name])

  let total = 0
  for (const row of rows) {
    const n = toNumber(read(row))
    if (!Number.isNaN(n)) total += n
  }
  return total
}
/* ---------- Export ---------- */

export interface ExportOptions {
  /** Colonnes exportées, par `name`. Sans ce paramètre, ou avec une liste vide, toutes les colonnes. */
  columnNames?: readonly string[]
  /** Séparateur de champs (défaut : « ; », celui qu'Excel attend avec une langue française). */
  separator?: string
  /** Écrit une première ligne avec les libellés des colonnes (défaut : true). */
  header?: boolean
  /**
   * Préfixe d'une apostrophe les textes qui commencent par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot,
   * pour qu'un tableur ne les exécute pas comme une formule (défaut : true). Les nombres ne sont pas touchés.
   */
  escapeFormulas?: boolean
  /** Langue des nombres écrits (défaut : 'fr-FR' : « 1250,5 »). */
  locale?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Date locale au format ISO : « 2026-11-24 », ou « 2026-11-24 10:30 » si elle a une heure. */
function isoLocal(t: number): string {
  const d = new Date(t)
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return d.getHours() || d.getMinutes() || d.getSeconds() ? `${day} ${pad(d.getHours())}:${pad(d.getMinutes())}` : day
}

/** Champ CSV : entre guillemets s'il contient le séparateur, un guillemet ou un saut de ligne. */
function csvField(v: string, separator: string): string {
  return v.includes(separator) || /["\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/**
 * Écrit les lignes au format CSV (RFC 4180 : fins de ligne CRLF, guillemets doublés). Renvoie une chaîne,
 * sans modifier les lignes. Ne trie ni ne filtre : passez les lignes que l'utilisateur voit.
 *
 *   const csv = exportCsv(rows.value, columns, { columnNames: ['ref', 'client', 'amount'] })
 *
 * - Les colonnes 'number' sont écrites sans séparateur de milliers (« 1250,5 »), les colonnes 'date' en ISO
 *   (« 2026-11-24 ») : un tableur les reconnaît comme des nombres et des dates.
 * - Un nombre (type `number` de JavaScript) est écrit de la même façon dans une colonne sans type, ou renvoyé
 *   par `exportText`. Une date invalide garde son texte d'origine.
 * - `exportText` remplace la valeur d'une colonne ; les valeurs vides donnent un champ vide.
 */
export function exportCsv<R>(
  rows: readonly R[],
  columns: readonly TableColumn<R>[],
  options: ExportOptions = {},
): string {
  const { columnNames, separator = ';', header = true, escapeFormulas = true, locale = 'fr-FR' } = options
  const targets = columnNames?.length ? columns.filter((c) => columnNames.includes(c.name)) : columns
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 20, useGrouping: false })

  const cell = (col: TableColumn<R>, row: R): string => {
    let text: string
    let isText = true
    if (col.exportText) {
      const v = col.exportText(row)
      if (isEmpty(v)) return ''
      isText = typeof v !== 'number'
      text = typeof v === 'number' ? number.format(v) : String(v)
    } else {
      const raw = col.value ? col.value(row) : (row as Record<string, unknown>)[col.name]
      if (isEmpty(raw)) return ''
      const type = col.type ?? 'string'
      // Une valeur déjà numérique reste un nombre, même sans `type: 'number'` ; dans une colonne 'date', c'est un horodatage.
      const n = type === 'number' || (type !== 'date' && typeof raw === 'number') ? toNumber(raw) : NaN
      const t = type === 'date' || raw instanceof Date ? toTime(raw) : NaN
      if (Number.isFinite(n)) {
        text = number.format(n)
        isText = false
      } else if (Number.isFinite(t)) {
        text = isoLocal(t)
        isText = false
      } else {
        text = String(raw)
      }
    }
    if (isText && escapeFormulas && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return csvField(text, separator)
  }

  const lines: string[] = []
  if (header) lines.push(targets.map((c) => csvField(c.label, separator)).join(separator))
  for (const row of rows) lines.push(targets.map((c) => cell(c, row)).join(separator))
  return lines.join('\r\n')
}

/**
 * Télécharge les lignes dans un fichier CSV (navigateur uniquement). Le fichier commence par un BOM UTF-8 :
 * Excel lit alors correctement les accents. Mêmes paramètres qu'exportCsv().
 *
 *   downloadCsv(rows.value, columns, 'commandes.csv')
 */
export function downloadCsv<R>(
  rows: readonly R[],
  columns: readonly TableColumn<R>[],
  filename = 'export.csv',
  options?: ExportOptions,
): void {
  if (typeof document === 'undefined') return
  const blob = new Blob(['\uFEFF', exportCsv(rows, columns, options)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/* ---------- Contexte partagé par SocleTable avec SocleRow et SocleCell ---------- */

/** Ce que SocleTable transmet à ses lignes et cellules (provide / inject). Interne. */
export interface TableContext {
  /** Colonnes du tableau, dans l'ordre d'affichage. */
  readonly columns: readonly TableColumn[]
  /** Espacement réduit des cellules. */
  readonly dense: boolean
  /** Traits entre les cellules. */
  readonly lines: TableLines
}

/** Traits entre les cellules d'un SocleTable. */
export type TableLines = 'horizontal' | 'vertical' | 'both' | 'none'

export const TABLE_CONTEXT: InjectionKey<TableContext> = Symbol('socle-table')

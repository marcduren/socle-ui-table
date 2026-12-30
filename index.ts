export { default as SocleCell } from './SocleCell.vue'
export { default as SocleHeadRow } from './SocleHeadRow.vue'
export { default as SocleRow } from './SocleRow.vue'
export { default as SocleTable } from './SocleTable.vue'
export { downloadCsv, exportCsv, filterRows, sortRows, sumColumn } from './table'
export type { CellAlign, ColumnType, ExportOptions, SortDirection, TableColumn, TableLines, TableSort } from './table'

/**
 * Version de socle-ui-table, identique au champ `version` de package.json.
 * À modifier avec lui à chaque publication.
 */
export const version = '0.6.0'

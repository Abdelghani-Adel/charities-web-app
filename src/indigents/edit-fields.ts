import type { IndigentChanges, RequestRow } from './api'

/** The name each changed field is shown under */
export const factOf = (field: keyof IndigentChanges) =>
  field === 'districtId' ? 'area' : field === 'typeIds' ? 'types' : field

/** The i18n key of a field that a request changes */
export const fieldKey = (type: RequestRow['type'], field: string) =>
  type === 'edit'
    ? `indigents.fields.${factOf(field as keyof IndigentChanges)}`
    : `aid.changes.${field}`

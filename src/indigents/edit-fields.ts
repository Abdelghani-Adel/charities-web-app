import type { IndigentChanges } from './api'

/** The name each changed field is shown under */
export const factOf = (field: keyof IndigentChanges) =>
  field === 'districtId' ? 'area' : field === 'typeIds' ? 'types' : field

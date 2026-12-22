import type { CharityValues } from './schemas'

/** Inputs of the charity form in the prototype's order; labels are charities.form.<name>. */
export const CHARITY_FIELDS: readonly {
  name: keyof CharityValues
  required?: boolean
  type?: 'tel' | 'email'
  hint?: string
  suggestions?: readonly string[]
  wide?: boolean
}[] = [
  { name: 'nameAr', required: true },
  { name: 'nameEn' },
  { name: 'licenseNumber', required: true, hint: 'charities.form.licenseHint' },
  { name: 'phone', required: true, type: 'tel' },
  { name: 'email', type: 'email' },
  { name: 'area', suggestions: ['حي الدهار', 'السقالة', 'الكوثر', 'الأحياء'] },
  { name: 'address', wide: true },
]

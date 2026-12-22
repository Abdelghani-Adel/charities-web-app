/** Arabic keyboards type ٠-٩ (or ۰-۹); the API stores plain 0-9. */
export const toLatinDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))

/** Reads a typed number: Arabic or Latin digits, with or without thousands separators. */
export const toNumber = (text: string) =>
  Number(toLatinDigits(text).replace(/[\s,٬]/g, '').replace('٫', '.'))

/** Folds spelling variants people mix when typing Arabic, so search finds either form. */
export const searchKey = (value: string) =>
  toLatinDigits(value)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '') // vowel marks and stretching
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()

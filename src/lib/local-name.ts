import i18n from '@/i18n'

export interface Named {
  nameAr: string
  nameEn: string | null
}

/** A name in the language in use; not everything has an English one. */
export const localName = (item: Named) => (i18n.language === 'en' && item.nameEn) || item.nameAr

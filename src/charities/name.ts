import i18n from '@/i18n'

/** A charity's name in the language in use; not every charity has an English one. */
export const charityName = (charity: { nameAr: string; nameEn: string | null }) =>
  (i18n.language === 'en' && charity.nameEn) || charity.nameAr

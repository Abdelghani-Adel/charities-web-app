import type { ListItem, Lists } from '@/lists/api'

const item = (id: string, nameAr: string, nameEn: string | null, isActive = true): ListItem => ({
  id,
  nameAr,
  nameEn,
  isActive,
})

/** The managed lists as GET /lists would return them. */
export const lists: Lists = {
  indigentTypes: [item('t1', 'أرامل', 'Widows'), item('t2', 'غارمين', 'Debtors')],
  districts: [
    item('d1', 'الدهار', 'Dahar'),
    item('d2', 'السقالة', null),
    item('d3', 'منطقة قديمة', 'Old area', false),
  ],
  aidCategories: [
    { ...item('a1', 'مال', 'Money'), unitType: 'money', duplicateWindowDays: 30 },
  ],
}

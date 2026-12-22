import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { cn } from 'cn'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import { type AidCategory, type ListItem, type ListKey, listsQuery } from '@/lists/api'
import { ListItemDialog } from '@/lists/list-item-dialog'

export const Route = createFileRoute('/_app/admin/lists')({
  beforeLoad: ({ context }) => requireAny(context.user, 'lists.manage'),
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: ListsPage,
})

/** The lists in tab order, each with the counts it shows. */
const LISTS: { key: ListKey; uses: string[] }[] = [
  { key: 'indigentTypes', uses: ['indigents'] },
  { key: 'districts', uses: ['indigents', 'charities'] },
  { key: 'aidCategories', uses: ['aid'] },
]

function ListsPage() {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const [open, setOpen] = useState(LISTS[0])
  const [editing, setEditing] = useState<ListItem | 'new' | null>(null)
  const items: (ListItem | AidCategory)[] = lists[open.key]
  const columns = [
    'nameAr',
    'nameEn',
    ...(open.key === 'aidCategories' ? ['unitType', 'days'] : []),
    ...open.uses,
    'status',
  ]

  return (
    <>
      <p className="text-muted-foreground">{t('lists.intro')}</p>
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b px-6 py-3 shell:flex-row shell:items-center shell:justify-between">
          <div role="group" aria-label={t('lists.which')} className="-ms-3 flex flex-wrap gap-1">
            {LISTS.map((list) => (
              <button
                key={list.key}
                type="button"
                aria-pressed={list === open}
                className={cn(
                  'rounded-lg px-3 py-2 font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                  list === open && 'bg-primary-soft text-primary hover:bg-primary-soft',
                )}
                onClick={() => setOpen(list)}
              >
                {t(`lists.${list.key}.title`)} ({formatNumber(lists[list.key].length)})
              </button>
            ))}
          </div>
          <Button onClick={() => setEditing('new')}>
            <Plus />
            {t(`lists.${open.key}.add`)}
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((key) => (
                <TableHead key={key}>{t(`lists.columns.${key}`)}</TableHead>
              ))}
              <TableHead>
                <span className="sr-only">{t('users.columns.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-semibold">{item.nameAr}</TableCell>
                <TableCell>{item.nameEn ?? '—'}</TableCell>
                {'unitType' in item && (
                  <>
                    <TableCell>{t(`lists.unit.${item.unitType}`)}</TableCell>
                    <TableCell>{formatNumber(item.duplicateWindowDays)}</TableCell>
                  </>
                )}
                {open.uses.map((key) => (
                  <TableCell key={key}>{formatNumber(item.uses?.[key] ?? 0)}</TableCell>
                ))}
                <TableCell>
                  <Badge variant={item.isActive ? 'success' : 'neutral'}>
                    {t(item.isActive ? 'lists.on' : 'lists.off')}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t('lists.editOne', { name: item.nameAr })}
                    onClick={() => setEditing(item)}
                  >
                    {t('users.edit.action')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!items.length && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="py-10 text-center text-muted-foreground"
                >
                  {t('lists.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      {editing && (
        <ListItemDialog
          list={open.key}
          item={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { pageOf, Pager } from '@/components/pager'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatNumber } from '@/lib/format'
import { PAGE_SIZE, usePage, usePageSize, useTab } from '@/lib/use-filters'
import { type AidCategory, type ListItem, type ListKey, listsQuery } from '@/lists/api'
import { ListItemDialog } from '@/lists/list-item-dialog'

export const Route = createFileRoute('/_app/admin/lists')({
  beforeLoad: ({ context }) => requireAny(context.user, 'lists.manage'),
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: ListsPage,
})

/** The lists in tab order, and the counts each shows. */
const TABS = ['indigentTypes', 'districts', 'aidCategories'] as const satisfies ListKey[]
const USES: Record<ListKey, string[]> = {
  indigentTypes: ['indigents'],
  districts: ['indigents', 'charities'],
  aidCategories: ['aid'],
}

function ListsPage() {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const [open, setOpen] = useTab(TABS)
  const [page, setPage] = usePage()
  const [size = PAGE_SIZE] = usePageSize()
  const [editing, setEditing] = useState<ListItem | 'new' | null>(null)
  const items: (ListItem | AidCategory)[] = lists[open]
  const columns = [
    'nameAr',
    'nameEn',
    ...(open === 'aidCategories' ? ['unitType', 'days'] : []),
    ...USES[open],
    'status',
  ]

  return (
    <>
      <p className="text-muted-foreground">{t('lists.intro')}</p>
      <Tabs value={open} onValueChange={setOpen}>
        <Card className="gap-0 py-0">
          <div className="flex flex-col gap-3 border-b px-6 py-3 shell:flex-row shell:items-center shell:justify-between">
            <TabsList aria-label={t('lists.which')} className="-ms-3">
              {TABS.map((key) => (
                <TabsTrigger key={key} value={key}>
                  {t(`lists.${key}.title`)} ({formatNumber(lists[key].length)})
                </TabsTrigger>
              ))}
            </TabsList>
            <Button onClick={() => setEditing('new')}>
              <Plus />
              {t(`lists.${open}.add`)}
            </Button>
          </div>
          <TabsContent value={open}>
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
                {pageOf(items, page, size).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-semibold">{item.nameAr}</TableCell>
                    <TableCell>{item.nameEn ?? '—'}</TableCell>
                    {'unitType' in item && (
                      <>
                        <TableCell>{t(`lists.unit.${item.unitType}`)}</TableCell>
                        <TableCell>{formatNumber(item.duplicateWindowDays)}</TableCell>
                      </>
                    )}
                    {USES[open].map((key) => (
                      <TableCell key={key}>{formatNumber(item.uses?.[key] ?? 0)}</TableCell>
                    ))}
                    <TableCell>
                      {item.isActive ? (
                        <span className="text-muted-foreground">{t('lists.on')}</span>
                      ) : (
                        <Badge variant="neutral">{t('lists.off')}</Badge>
                      )}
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
            <Pager
              page={page}
              pageSize={size}
              total={items.length}
              onPage={(next, options) => void setPage(next, options)}
            />
          </TabsContent>
        </Card>
      </Tabs>
      {editing && (
        <ListItemDialog
          list={open}
          item={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

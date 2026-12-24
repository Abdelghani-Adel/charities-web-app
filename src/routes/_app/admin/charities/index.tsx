import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { parseAsString } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { charitiesQuery } from '@/charities/api'
import { CharityStatusBadge } from '@/charities/status-badge'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { SearchBox } from '@/components/search-box'
import { ErrorPage, PendingPage } from '@/components/status-page'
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
import { localName } from '@/lib/local-name'
import { useFilters } from '@/lib/use-filters'

export const Route = createFileRoute('/_app/admin/charities/')({
  component: CharitiesPage,
})

const COLUMNS = ['name', 'license', 'area', 'owner', 'users', 'status'] as const

function CharitiesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { filters, setFilters, page, paging, setPage, filtered } = useFilters({
    q: parseAsString.withDefault(''),
  })
  const list = usePrintableList(paging, (asked) => charitiesQuery({ q: filters.q, ...asked }))
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <>
      <PrintHeading
        list={list}
        title={t('nav.admin.charities')}
        filters={[[t('print.search'), filters.q]]}
      />
      <div className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <SearchBox
            label={t('charities.search')}
            value={filters.q}
            onSearch={(q) => setFilters({ q }, { history: 'replace' })}
          />
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton list={list} />
          <Button asChild>
            <Link to="/admin/charities/new">
              <Plus />
              {t('charities.register')}
            </Link>
          </Button>
        </div>
      </div>
      <Card className="gap-0 py-0">
        <Table className="print:text-xs">
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key}>{t(`charities.columns.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((charity) => (
              <TableRow
                key={charity.id}
                className="cursor-pointer"
                onClick={() =>
                  void navigate({
                    to: '/admin/charities/$charityId',
                    params: { charityId: charity.id },
                  })
                }
              >
                <TableCell>
                  <Link
                    to="/admin/charities/$charityId"
                    params={{ charityId: charity.id }}
                    className="font-semibold text-primary hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {charity.nameAr}
                  </Link>
                  {charity.nameEn && (
                    <span className="block text-xs text-muted-foreground">{charity.nameEn}</span>
                  )}
                </TableCell>
                <TableCell>
                  <bdi>{charity.licenseNumber}</bdi>
                </TableCell>
                <TableCell>{charity.district ? localName(charity.district) : '—'}</TableCell>
                <TableCell>{charity.ownerName}</TableCell>
                <TableCell>{charity.userCount}</TableCell>
                <TableCell>
                  <CharityStatusBadge status={charity.status} />
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(filtered ? 'charities.noMatch' : 'charities.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
      </Card>
    </>
  )
}

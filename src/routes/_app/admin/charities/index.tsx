import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { charitiesQuery } from '@/charities/api'
import { CharityStatusBadge } from '@/charities/status-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { localName } from '@/lib/local-name'
import { searchKey } from '@/lib/text'

export const Route = createFileRoute('/_app/admin/charities/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(charitiesQuery),
  component: CharitiesPage,
})

const COLUMNS = ['name', 'license', 'area', 'owner', 'users', 'status'] as const

function CharitiesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: charities } = useSuspenseQuery(charitiesQuery)
  const [search, setSearch] = useState('')

  const wanted = searchKey(search)
  const shown = charities.filter((c) =>
    [c.nameAr, c.nameEn ?? '', c.licenseNumber].some((v) => searchKey(v).includes(wanted)),
  )

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-105">
          <Search
            aria-hidden
            className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            className="ps-9"
            aria-label={t('charities.search')}
            placeholder={t('charities.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button asChild>
          <Link to="/admin/charities/new">
            <Plus />
            {t('charities.register')}
          </Link>
        </Button>
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key}>{t(`charities.columns.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((charity) => (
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
            {!shown.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(charities.length ? 'charities.noMatch' : 'charities.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </>
  )
}

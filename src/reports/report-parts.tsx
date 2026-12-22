import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from '@/auth/use-user'
import { formatDateTime, formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import type { AidCategory } from '@/lists/api'

/** Names the page while it is open: browsers suggest the title as the name of the PDF. */
export function useReportTitle(title: string) {
  const { i18n } = useTranslation()
  useEffect(() => {
    const before = document.title
    document.title = title
    return () => {
      document.title = before
    }
  }, [title, i18n.language])
}

/** What the report was filtered by, in words, since paper has no filters. */
export function ReportScope({
  from,
  to,
  category,
  more = [],
}: {
  from: string | null
  to: string | null
  category: AidCategory | undefined
  /** Other filters, each with what it is set to */
  more?: (readonly [label: string, value: string])[]
}) {
  const { t } = useTranslation()
  return (
    <p className="text-muted-foreground">
      {t('report.period')}: {from || to ? '' : t('report.always')}
      {from && ` ${t('common.from')} ${formatDay(from)}`}
      {to && ` ${t('common.to')} ${formatDay(to)}`}
      {' · '}
      {t('aid.fields.category')}: {category ? localName(category) : t('aid.anyCategory')}
      {more.map(([label, value]) => ` · ${label}: ${value}`)}
    </p>
  )
}

export function ReportTotals({ totals }: { totals: (readonly [label: string, value: string])[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {totals.map(([label, value]) => (
        <div key={label} className="rounded-lg border px-4 py-3">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-lg font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What the figures cover, who made the report and when. */
export function ReportFooter({ scope, at }: { scope: string; at: number }) {
  const { t } = useTranslation()
  const user = useUser()
  return (
    <footer className="flex flex-col gap-1 border-t pt-4 text-xs text-muted-foreground">
      <p>{scope}</p>
      <p>
        {t('report.made', {
          name: user.fullName,
          place: user.charity ? localName(user.charity) : t('app.platform'),
          date: formatDateTime(new Date(at).toISOString()),
        })}
      </p>
    </footer>
  )
}

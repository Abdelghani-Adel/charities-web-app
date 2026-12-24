import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { formatDay, formatNumber } from '@/lib/format'
import { localName, type Named } from '@/lib/local-name'
import type { AuditChange, AuditEntry } from './api'

const MONEY = ['amount', 'targetAmount']
const DAYS = ['date', 'aidDate', 'incidentDate', 'deadline', 'contributionDate']

/** More than this many lines start folded */
const FOLD_AFTER = 3

/** What an action changed: one line for each field, old then new. */
export function AuditChanges({ entry, unfolded }: { entry: AuditEntry; unfolded?: boolean }) {
  const { t } = useTranslation()
  const { hidden, changes } = entry
  if (hidden) return <span className="text-muted-foreground">{t('audit.hidden')}</span>
  if (!changes.length) return '—'
  const list = (
    <ul className="flex flex-col gap-1">
      {changes.map((change) => (
        <ChangeLine key={change.field} entry={entry} change={change} />
      ))}
    </ul>
  )
  if (unfolded || changes.length <= FOLD_AFTER) return list
  return (
    <details>
      <summary className="cursor-pointer font-medium text-primary">
        {t('audit.details', { count: changes.length, shown: formatNumber(changes.length) })}
      </summary>
      <div className="pt-2">{list}</div>
    </details>
  )
}

function ChangeLine({ entry, change }: { entry: AuditEntry; change: AuditChange }) {
  const { t } = useTranslation()
  const { field, before, after } = change
  return (
    <li className="break-words whitespace-pre-line">
      <span className="text-muted-foreground">
        {t(`audit.field.${field}`, { defaultValue: field })}:{' '}
      </span>
      {before !== null && (
        <>
          <del className="text-muted-foreground">
            <bdi>{valueText(t, entry, field, before)}</bdi>
          </del>{' '}
          <span className="sr-only">{t('audit.became')}</span>
          <span aria-hidden className="inline-block rtl:rotate-180">
            →
          </span>{' '}
        </>
      )}
      <bdi>{after === null ? '—' : valueText(t, entry, field, after)}</bdi>
    </li>
  )
}

const isNamed = (value: unknown): value is Named =>
  typeof value === 'object' && value !== null && 'nameAr' in value

/** The i18n key of a value that is a code, by the field it is in. */
function codeKey({ entityType, action }: AuditEntry, field: string, value: string) {
  switch (field) {
    case 'status':
      if (entityType === 'aid') return `aid.status.${value}`
      if (entityType === 'fundraising_case' || entityType === 'contribution')
        return `fundraising.status.${value}`
      return entityType === 'abuse_report' ? `abuse.status.${value}` : `indigents.status.${value}`
    case 'visibility':
      return `aid.visibility.${value}`
    case 'maritalStatus':
      return `indigents.marital.${value}`
    case 'unitType':
      return `lists.unit.${value}`
    case 'type':
      return `abuse.type.${value}`
    case 'caseType':
      return `fundraising.type.${value}`
    case 'role':
      return `audit.role.${value}`
    case 'permissions':
      return `admins.permission.${value.replace('.', '_')}.name`
    case 'source':
      return `audit.source.${value}`
    case 'reason':
      // Elsewhere the reason is what someone wrote
      return action === 'auth.login_failed' ? `audit.loginFailed.${value}` : undefined
  }
}

function valueText(t: TFunction, entry: AuditEntry, field: string, value: unknown): string {
  if (Array.isArray(value))
    return value.map((one) => valueText(t, entry, field, one)).join(t('common.comma'))
  if (value === null || value === undefined) return '—'
  if (isNamed(value)) return localName(value)
  if (typeof value === 'boolean') return t(value ? 'common.yes' : 'common.no')
  if (MONEY.includes(field))
    return t('common.egp', { amount: formatNumber(Number(value)) })
  if (typeof value === 'object') return JSON.stringify(value)
  const text = String(value)
  if (DAYS.includes(field)) return formatDay(text)
  const key = codeKey(entry, field, text)
  return key ? t(key, { defaultValue: text }) : text
}

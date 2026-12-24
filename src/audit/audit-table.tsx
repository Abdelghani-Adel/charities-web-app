import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { localName } from '@/lib/local-name'
import type { AuditEntry } from './api'
import { AuditChanges } from './audit-changes'

const COLUMNS = ['time', 'user', 'action', 'details'] as const

export function AuditTable({
  entries,
  empty,
  unfolded,
}: {
  entries: AuditEntry[]
  empty: string
  /** Shows every change in full, for paper */
  unfolded?: boolean
}) {
  const { t } = useTranslation()
  return (
    <Table className="print:text-xs">
      <TableHeader>
        <TableRow>
          {COLUMNS.map((key) => (
            <TableHead key={key}>{t(`audit.columns.${key}`)}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id} className="*:align-top">
            <TableCell>{formatDateTime(entry.createdAt)}</TableCell>
            <TableCell>
              <Who actor={entry.actor} />
            </TableCell>
            <TableCell>
              <div className="max-w-60 min-w-40 whitespace-normal">
                {t(`audit.action.${entry.action}`, { defaultValue: entry.action })}
                <Subject subject={entry.subject} />
              </div>
            </TableCell>
            <TableCell>
              <div className="max-w-110 min-w-60 print:min-w-0 whitespace-normal">
                <AuditChanges entry={entry} unfolded={unfolded} />
              </div>
            </TableCell>
          </TableRow>
        ))}
        {!entries.length && (
          <TableRow>
            <TableCell
              colSpan={COLUMNS.length}
              className="py-10 text-center whitespace-normal text-muted-foreground"
            >
              {empty}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

function Who({ actor }: { actor: AuditEntry['actor'] }) {
  const { t } = useTranslation()
  if (!actor) return t('audit.nobody')
  return (
    <>
      <span className="font-semibold">{actor.fullName}</span>
      <span className="block text-xs text-muted-foreground">
        {t(`audit.role.${actor.role}`)}
        {actor.charity && ` · ${localName(actor.charity)}`}
      </span>
    </>
  )
}

function Subject({ subject }: { subject: AuditEntry['subject'] }) {
  if (!subject) return null
  const name = localName(subject)
  const link = 'block font-semibold text-primary hover:underline'
  if (subject.caseId)
    return (
      <Link
        to="/admin/fundraising/$caseId"
        params={{ caseId: subject.caseId }}
        className={link}
      >
        {name}
      </Link>
    )
  if (!subject.indigentId) return <span className="block text-muted-foreground">{name}</span>
  return (
    <Link
      to="/admin/indigents/$indigentId"
      params={{ indigentId: subject.indigentId }}
      className={link}
    >
      {name}
    </Link>
  )
}

import { Link } from '@tanstack/react-router'
import { ChevronDown, FileText, Flag, Heart, SquarePen } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ReportAbuseDialog } from '@/abuse/report-abuse'
import { ClearFlagButton } from '@/abuse/undo-actions'
import { RecordAidButton } from '@/aid/record-aid-button'
import { areaOf, can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Indigent } from './api'

interface Props {
  person: Indigent
  onReported: () => void
}

/** What can be done with a person's file. */
export function ProfileActions(props: Props) {
  const area = areaOf(useUser())
  return area === 'admin' ? <AdminActions person={props.person} /> : <CharityActions {...props} />
}

function AdminActions({ person }: { person: Indigent }) {
  const { t } = useTranslation()
  const user = useUser()
  const params = { indigentId: person.id }
  return (
    <>
      <Button variant="outline" asChild>
        <Link to="/admin/indigents/$indigentId/report" params={params}>
          <FileText />
          {t('report.action')}
        </Link>
      </Button>
      {person.isFlagged && <ClearFlagButton person={person} />}
      {can(user, 'indigents.review') && (
        <Button variant="outline" asChild>
          <Link to="/admin/indigents/$indigentId/edit" params={params}>
            <SquarePen />
            {t('edit.action.admin')}
          </Link>
        </Button>
      )}
    </>
  )
}

/** What the file is mostly opened for as a button, the rest in a menu. */
function CharityActions({ person, onReported }: Props) {
  const { t } = useTranslation()
  const user = useUser()
  const [reporting, setReporting] = useState(false)
  const picked = useRef(false)
  const params = { indigentId: person.id }
  return (
    <>
      <RecordAidButton indigentId={person.id} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            {t('indigents.more')}
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-60"
          // Only once the menu is gone, so that the dialog gives the focus back to its button
          onCloseAutoFocus={() => {
            if (picked.current) setReporting(true)
            picked.current = false
          }}
        >
          <DropdownMenuItem className="py-2.5" asChild>
            <Link to="/charity/indigents/$indigentId/report" params={params}>
              <FileText />
              {t('report.action')}
            </Link>
          </DropdownMenuItem>
          {/* One request at a time */}
          {can(user, 'indigents.request') && !person.openEdits.some((edit) => edit.own) && (
            <DropdownMenuItem className="py-2.5" asChild>
              <Link to="/charity/indigents/$indigentId/edit" params={params}>
                <SquarePen />
                {t('edit.action.charity')}
              </Link>
            </DropdownMenuItem>
          )}
          {can(user, 'fundraising.manage') && (
            <DropdownMenuItem className="py-2.5" asChild>
              <Link to="/charity/fundraising/new" search={{ for: person.id }}>
                <Heart />
                {t('fundraising.new.action')}
              </Link>
            </DropdownMenuItem>
          )}
          {can(user, 'abuse.report') && (
            <DropdownMenuItem
              className="py-2.5"
              variant="destructive"
              onSelect={() => {
                picked.current = true
              }}
            >
              <Flag />
              {t('abuse.action')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {reporting && (
        <ReportAbuseDialog
          person={person}
          onSent={onReported}
          onClose={() => setReporting(false)}
        />
      )}
    </>
  )
}

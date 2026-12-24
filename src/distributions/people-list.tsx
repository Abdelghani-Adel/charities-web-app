import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { CircleCheck, MessageSquareText, TriangleAlert, UserMinus, UserPlus } from 'lucide-react'
import { parseAsStringLiteral } from 'nuqs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AidActions } from '@/aid/aid-actions'
import { SimilarAid } from '@/aid/aid-parts'
import { aidKey } from '@/aid/api'
import { today } from '@/aid/schemas'
import { useUser } from '@/auth/use-user'
import { ClearFilters } from '@/components/clear-filters'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FormField } from '@/components/form-field'
import { Pager } from '@/components/pager'
import { ReasonDialog } from '@/components/reason-dialog'
import { SearchBox } from '@/components/search-box'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { FlagBadge, IndigentStatusBadge } from '@/indigents/badges'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { useAction } from '@/lib/use-action'
import { useFilters } from '@/lib/use-filters'
import { usePrivateSearch } from '@/lib/use-private-search'
import {
  type Distribution,
  giveReason,
  type Listed,
  PEOPLE_STATES,
  type PeopleState,
  peopleQuery,
  removePeople,
} from './api'
import { receivedAt } from './distribution-parts'
import { NotListed } from './not-listed'
import { ReceiveButton } from './receive-button'

/**
 * Everyone on the list, to mark them as received or to prepare the list. Rows,
 * not a table, so that the button is in reach on a phone.
 */
export function PeopleList({ item, mode }: { item: Distribution; mode: 'receive' | 'prepare' }) {
  const { t } = useTranslation()
  const { filters, setFilters, page, paging, setPage, filtered } = useFilters({
    state: parseAsStringLiteral(PEOPLE_STATES),
  })
  const { state } = filters
  const [q, setQ] = usePrivateSearch()
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const { data, error, isPlaceholderData } = useQuery(
    peopleQuery(item.id, { q, state: state ?? undefined, ...paging }),
  )
  const preparing = mode === 'prepare'
  // Nothing means today, also after midnight. Not in the address, where it could be left over
  const [day, setDay] = useState('')
  const dayWrong = !!day && (day < item.date || day > today())
  const searchedId = readNationalId(q) && cleanNationalId(q)
  const counts = {
    waiting: item.listed - item.received,
    received: item.received,
    recent: item.recent,
  }
  const choose = (people: Listed[], on: boolean) => {
    const next = new Set(chosen)
    for (const { indigent } of people) {
      if (on) next.add(indigent.id)
      else next.delete(indigent.id)
    }
    setChosen(next)
  }
  const waiting = data?.items.filter((one) => !one.received) ?? []

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox
          label={t('distributions.people.search')}
          value={q}
          onSearch={(text) => {
            setQ(text)
            if (page > 1) setPage(1)
          }}
        />
        <NativeSelect
          className="sm:w-60"
          aria-label={t('distributions.people.state')}
          value={state ?? ''}
          onChange={(e) => setFilters({ state: (e.target.value || null) as PeopleState | null })}
        >
          <option value="">
            {t('distributions.people.any', { shown: formatNumber(item.listed) })}
          </option>
          {PEOPLE_STATES.map((one) => (
            <option key={one} value={one}>
              {t(`distributions.people.${one}`, { shown: formatNumber(counts[one]) })}
            </option>
          ))}
        </NativeSelect>
        <ClearFilters
          shown={filtered || !!q}
          onClear={() => {
            setQ('')
            setFilters(null)
          }}
        />
        {preparing && (
          <Button className="sm:ms-auto" asChild>
            <Link
              to="/charity/distributions/$distributionId/people"
              params={{ distributionId: item.id }}
            >
              <UserPlus />
              {t('distributions.people.add')}
            </Link>
          </Button>
        )}
      </div>
      {!preparing && item.started && item.date < today() && (
        <FormField
          fieldClassName="sm:max-w-80"
          label={t('distributions.receive.day')}
          hint={t('distributions.receive.dayHint')}
          type="date"
          min={item.date}
          max={today()}
          value={day || today()}
          onValueChange={(value) => setDay(value === today() ? '' : value)}
          errors={dayWrong ? [{ message: 'distributions.receive.dayWrong' }] : undefined}
        />
      )}
      {error ? (
        <ErrorPage error={error} reset={() => undefined} />
      ) : !data ? (
        <PendingPage />
      ) : item.status === 'open' &&
        searchedId &&
        !state &&
        !data.items.length &&
        !isPlaceholderData ? (
        <NotListed distributionId={item.id} nationalId={searchedId} />
      ) : (
        <Card className="gap-0 py-0">
          {preparing && !!waiting.length && (
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-6">
              <label className="me-auto flex items-center gap-3 text-muted-foreground">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  aria-label={t('indigents.selectPage')}
                  checked={waiting.every((one) => chosen.has(one.indigent.id))}
                  onChange={(e) => choose(waiting, e.target.checked)}
                />
                {t('distributions.people.chosen', { shown: formatNumber(chosen.size) })}
              </label>
              <ChosenActions
                distributionId={item.id}
                chosen={[...chosen]}
                onDone={() => setChosen(new Set())}
              />
            </div>
          )}
          <ul className="divide-y">
            {data.items.map((one) => (
              <li
                key={one.indigent.id}
                className="relative isolate flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6"
              >
                {preparing && (
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label={t('distributions.people.select', { name: one.indigent.fullName })}
                    disabled={!!one.received}
                    checked={chosen.has(one.indigent.id)}
                    onChange={(e) => choose([one], e.target.checked)}
                  />
                )}
                <Person one={one} detailed={preparing} />
                {one.received ? (
                  <AidActions aid={one.received.aid} name={one.indigent.fullName} cancelOnly />
                ) : (
                  !preparing &&
                  item.started && (
                    <ReceiveButton
                      distributionId={item.id}
                      indigentId={one.indigent.id}
                      name={one.indigent.fullName}
                      day={day || undefined}
                      disabled={dayWrong}
                    />
                  )
                )}
              </li>
            ))}
          </ul>
          {!data.items.length && (
            <p className="px-6 py-10 text-center text-muted-foreground">
              {t(`distributions.people.${filtered || q ? 'noMatch' : 'empty'}`)}
            </p>
          )}
          <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </Card>
      )}
    </>
  )
}

function Person({ one, detailed }: { one: Listed; detailed: boolean }) {
  const { t } = useTranslation()
  const { charity } = useUser()
  const { indigent, received, recent, reason } = one
  // Marked while looking on, not before the list was opened
  const [before] = useState(!!received)
  const fresh = !!received && !before
  return (
    <div className="flex min-w-0 flex-1 basis-52 flex-col gap-1">
      {fresh && (
        <span
          aria-hidden
          className="absolute inset-0 -z-10 animate-out bg-success-soft duration-1500 ease-in fade-out fill-mode-forwards"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to="/charity/indigents/$indigentId"
          params={{ indigentId: indigent.id }}
          className="font-semibold text-primary hover:underline"
        >
          {indigent.fullName}
        </Link>
        {indigent.status !== 'active' && <IndigentStatusBadge status={indigent.status} />}
        {indigent.isFlagged && <FlagBadge />}
        {!!recent.length && (
          <Badge variant={reason ? 'neutral' : 'warning'}>
            <TriangleAlert aria-hidden />
            {t('distributions.recent')}
          </Badge>
        )}
      </div>
      <span className="text-xs text-muted-foreground">
        <bdi>{indigent.nationalId}</bdi>
        {indigent.district && ` · ${localName(indigent.district)}`}
      </span>
      {received && (
        <span className="flex items-center gap-1.5 text-xs font-medium text-success">
          <CircleCheck
            aria-hidden
            className={cn('size-4 shrink-0', fresh && 'animate-in duration-300 zoom-in-50 fade-in')}
          />
          {t('distributions.receive.at', { time: receivedAt(received), by: received.by })}
        </span>
      )}
      {!!recent.length && reason && (
        <span className="text-xs break-words">
          {t('distributions.decided', { reason })}
        </span>
      )}
      {detailed && !!recent.length && <SimilarAid aid={recent} ownCharityId={charity?.id} />}
    </div>
  )
}

/** For the people ticked while preparing: one reason for all of them, or off the list. */
function ChosenActions({
  distributionId,
  chosen,
  onDone,
}: {
  distributionId: string
  chosen: string[]
  onDone: () => void
}) {
  const { t } = useTranslation()
  const [asking, setAsking] = useState(false)
  const [removing, setRemoving] = useState(false)
  const remove = useAction({
    run: () => removePeople(distributionId, chosen),
    refresh: aidKey,
    done: 'distributions.people.removed',
    onDone: () => {
      setRemoving(false)
      onDone()
    },
  })
  const explain = useAction({
    run: (reason: string) => giveReason(distributionId, chosen, reason),
    refresh: aidKey,
    done: 'distributions.reason.done',
    onDone: () => {
      setAsking(false)
      onDone()
    },
  })
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" disabled={!chosen.length} onClick={() => setAsking(true)}>
        <MessageSquareText />
        {t('distributions.reason.action')}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!chosen.length || remove.isPending}
        onClick={() => setRemoving(true)}
      >
        <UserMinus />
        {t('distributions.people.remove')}
      </Button>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('distributions.people.removeTitle')}
        text={t('distributions.people.removeText', { shown: formatNumber(chosen.length) })}
        action={t('distributions.people.remove')}
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
      {asking && (
        <ReasonDialog
          title={t('distributions.reason.title')}
          description={t('distributions.reason.text')}
          hint={t('distributions.reason.hint')}
          submit={t('distributions.reason.submit')}
          maxLength={500}
          pending={explain.isPending}
          onSubmit={explain.mutate}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  )
}

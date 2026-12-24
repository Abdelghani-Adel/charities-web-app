import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, CircleCheck, Loader2, TriangleAlert, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from '@/auth/use-user'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { registryKey } from '@/indigents/api'
import { IndigentsList } from '@/indigents/indigents-list'
import { NationalIdResult } from '@/indigents/national-id-result'
import { ApiError } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { formatNumber } from '@/lib/format'
import { toNumber } from '@/lib/text'
import { AidFields } from './aid-fields'
import { aidKey, type DuplicateAid, recordAid } from './api'
import { type Decisions, DuplicateDialog } from './duplicate-dialog'
import { type AidValues, emptyAid } from './schemas'
import { useAidForm } from './use-aid-form'

/** The most the API takes at once */
const MAX_PEOPLE = 200

interface Person {
  id: string
  fullName: string
}

/** Names saved without a warning, saved with a reason, and left out */
type Outcome = Record<'saved' | 'warned' | 'excluded', string[]>

/** Records the same aid for one or more people, one record for each (FR-D2, D5, D7, D8). */
export function RecordAid({
  person,
  back,
  onAgain,
}: {
  /** The person whose file it was started from */
  person?: Person
  back: LinkProps
  /** Starts an empty form */
  onAgain: () => void
}) {
  const { t } = useTranslation()
  const { charity } = useUser()
  const queryClient = useQueryClient()
  const [chosen, setChosen] = useState<ReadonlyMap<string, Person>>(
    () => new Map(person ? [[person.id, person]] : []),
  )
  const [picking, setPicking] = useState(!person)
  const [tried, setTried] = useState(false)
  const [duplicates, setDuplicates] = useState<DuplicateAid>()
  const nameOf = (id: string) => chosen.get(id)?.fullName ?? ''

  const saving = useMutation({
    mutationFn: async ({
      values,
      decisions,
    }: {
      values: AidValues
      decisions: Decisions
    }): Promise<Outcome | null> => {
      const ids = [...chosen.keys()]
      try {
        const { records } = await recordAid({
          ...values,
          value: toNumber(values.value),
          people: ids
            .filter((id) => decisions.get(id) !== null)
            .map((id) => ({ indigentId: id, reason: decisions.get(id) ?? undefined })),
        })
        const names = (warned: boolean) =>
          records.filter((r) => r.warned === warned).map((r) => nameOf(r.indigentId))
        return {
          saved: names(false),
          warned: names(true),
          excluded: ids.filter((id) => decisions.get(id) === null).map(nameOf),
        }
      } catch (error) {
        // Not a failure: the user decides about each person first
        if (!(error instanceof ApiError) || error.code !== 'DUPLICATE_AID') throw error
        setDuplicates(error.details as DuplicateAid)
        return null
      }
    },
    onSuccess: (outcome) => {
      if (!outcome) return
      void queryClient.invalidateQueries({ queryKey: aidKey })
      void queryClient.invalidateQueries({ queryKey: registryKey })
    },
    // Shown beside the save button, behind the dialog
    onError: () => setDuplicates(undefined),
  })
  const form = useAidForm(emptyAid(), (values) => {
    if (chosen.size && chosen.size <= MAX_PEOPLE)
      return saving.mutateAsync({ values, decisions: new Map() }).catch(() => undefined)
  })
  const choose = (people: Person[], on: boolean) => {
    const next = new Map(chosen)
    for (const { id, fullName } of people) {
      if (on) next.set(id, { id, fullName })
      else next.delete(id)
    }
    setChosen(next)
  }
  const peopleError = !chosen.size
    ? tried && t('aid.form.nobody')
    : chosen.size > MAX_PEOPLE && t('aid.form.tooMany', { max: MAX_PEOPLE })

  if (saving.data) return <Summary outcome={saving.data} back={back} onAgain={onAgain} />

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem] shell:gap-6">
      <UnsavedGuard
        // The person whose file it was started from was not chosen here
        changed={() => !form.state.isDefaultValue || chosen.size > (person ? 1 : 0)}
      />
      <div className="flex min-w-0 flex-col gap-4 shell:gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('aid.form.details')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              id="record-aid"
              noValidate
              className="grid items-start gap-4 xl:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault()
                setTried(true)
                void submitAndShowErrors(e.currentTarget, () => form.handleSubmit())
              }}
            >
              <AidFields form={form} />
            </form>
          </CardContent>
        </Card>
        {picking ? (
          <section className="flex flex-col gap-3" aria-label={t('aid.form.people')}>
            <h2 className="text-base font-semibold">{t('aid.form.people')}</h2>
            <IndigentsList
              selection={{ has: (id) => chosen.has(id), onChange: choose }}
              unlisted={(nationalId) => <NationalIdResult nationalId={nationalId} />}
            />
          </section>
        ) : (
          <Button variant="outline" className="self-start" onClick={() => setPicking(true)}>
            <UserPlus />
            {t('aid.form.addPeople')}
          </Button>
        )}
        {/* Where the summary is below the list instead of beside it */}
        {!!chosen.size && (
          <Button
            type="submit"
            form="record-aid"
            className="sticky bottom-4 z-10 h-11 self-center shadow-lg xl:hidden"
            disabled={saving.isPending}
          >
            {saving.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
            {t('aid.form.submit')} ({formatNumber(chosen.size)})
          </Button>
        )}
      </div>
      <Card className="xl:sticky xl:top-4">
        <CardHeader>
          <CardTitle>
            {t('aid.form.chosen', { count: chosen.size, shown: formatNumber(chosen.size) })}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!!chosen.size && (
            <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto py-0.5">
              {[...chosen.values()].map((one) => (
                <li key={one.id} className="flex items-center justify-between gap-2">
                  {one.fullName}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t('aid.form.remove', { name: one.fullName })}
                    onClick={() => choose([one], false)}
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground">{t('aid.form.summary')}</p>
          {peopleError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {peopleError}
            </p>
          )}
          {saving.error && (
            <Alert variant="danger">
              <TriangleAlert />
              <AlertDescription>{t(errorKey(saving.error))}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" form="record-aid" disabled={saving.isPending}>
            {saving.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
            {t('aid.form.submit')}
          </Button>
          <Button variant="outline" asChild>
            <Link {...back}>{t('common.cancel')}</Link>
          </Button>
        </CardContent>
      </Card>
      {duplicates && (
        <DuplicateDialog
          duplicates={duplicates}
          nameOf={nameOf}
          ownCharityId={charity?.id}
          total={chosen.size}
          pending={saving.isPending}
          onSave={(decisions) => saving.mutate({ values: form.state.values, decisions })}
          onClose={() => setDuplicates(undefined)}
        />
      )}
    </div>
  )
}

function Summary({
  outcome,
  back,
  onAgain,
}: {
  outcome: Outcome
  back: LinkProps
  onAgain: () => void
}) {
  const { t } = useTranslation()
  const count = outcome.saved.length + outcome.warned.length
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>
            {t('aid.done.title', { count, shown: formatNumber(count) })}
          </AlertDescription>
        </Alert>
        <dl className="flex flex-col gap-3">
          {(['saved', 'warned', 'excluded'] as const)
            .filter((key) => outcome[key].length)
            .map((key) => (
              <div key={key}>
                <dt className="text-xs text-muted-foreground">{t(`aid.done.${key}`)}</dt>
                <dd className="font-medium">{outcome[key].join(t('common.comma'))}</dd>
              </div>
            ))}
        </dl>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link {...back}>{t('aid.done.back')}</Link>
          </Button>
          <Button variant="outline" onClick={onAgain}>
            {t('aid.done.again')}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

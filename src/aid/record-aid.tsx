import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, CircleCheck, Loader2, TriangleAlert, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from '@/auth/use-user'
import { FieldFrame } from '@/components/field-frame'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { registryKey } from '@/indigents/api'
import { IndigentsList } from '@/indigents/indigents-list'
import { NationalIdResult } from '@/indigents/national-id-result'
import { ApiError } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { toNumber } from '@/lib/text'
import { listsQuery } from '@/lists/api'
import { aidKey, type DuplicateAid, recordAid, VISIBILITIES } from './api'
import { type Decisions, DuplicateDialog } from './duplicate-dialog'
import { aidSchema, type AidValues, emptyAid, today } from './schemas'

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
  const { data: lists } = useSuspenseQuery(listsQuery)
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
  const form = useForm({
    defaultValues: emptyAid(),
    validators: { onSubmit: aidSchema },
    onSubmit: ({ value }) => {
      if (chosen.size && chosen.size <= MAX_PEOPLE)
        saving.mutate({ values: value, decisions: new Map() })
    },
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
    <div className="grid items-start gap-4 shell:grid-cols-[minmax(0,1fr)_18rem] shell:gap-6">
      <div className="flex min-w-0 flex-col gap-4 shell:gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('aid.form.details')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              id="record-aid"
              noValidate
              className="grid items-start gap-4 shell:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault()
                setTried(true)
                void form.handleSubmit()
              }}
            >
              <form.Field name="categoryId">
                {(field) => (
                  <FieldFrame
                    label={t('aid.fields.category')}
                    required
                    errors={field.state.meta.errors}
                  >
                    {(control) => (
                      <NativeSelect
                        {...control}
                        name="categoryId"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                      >
                        <option value="">{t('aid.form.chooseCategory')}</option>
                        {lists.aidCategories
                          .filter((category) => category.isActive)
                          .map((category) => (
                            <option key={category.id} value={category.id}>
                              {localName(category)}
                            </option>
                          ))}
                      </NativeSelect>
                    )}
                  </FieldFrame>
                )}
              </form.Field>
              <form.Field name="aidDate">
                {(field) => (
                  <FormField
                    label={t('aid.fields.date')}
                    required
                    name="aidDate"
                    type="date"
                    max={today()}
                    value={field.state.value}
                    onValueChange={field.handleChange}
                    onBlur={field.handleBlur}
                    errors={field.state.meta.errors}
                  />
                )}
              </form.Field>
              <form.Subscribe selector={(s) => s.values.categoryId}>
                {(categoryId) => {
                  const category = lists.aidCategories.find((c) => c.id === categoryId)
                  return (
                    <form.Field name="value">
                      {(field) => (
                        <FormField
                          label={t(`aid.form.value.${category?.unitType ?? 'any'}`)}
                          hint={t('aid.form.valueHint')}
                          required
                          name="value"
                          inputMode="decimal"
                          autoComplete="off"
                          value={field.state.value}
                          onValueChange={field.handleChange}
                          onBlur={field.handleBlur}
                          errors={field.state.meta.errors}
                        />
                      )}
                    </form.Field>
                  )
                }}
              </form.Subscribe>
              <form.Field name="description">
                {(field) => (
                  <FormField
                    label={t('aid.form.description')}
                    hint={t('aid.form.descriptionHint')}
                    name="description"
                    autoComplete="off"
                    value={field.state.value}
                    onValueChange={field.handleChange}
                    onBlur={field.handleBlur}
                    errors={field.state.meta.errors}
                  />
                )}
              </form.Field>
              <form.Field name="visibility">
                {(field) => (
                  <fieldset className="shell:col-span-2">
                    <legend className="mb-2 text-sm leading-none font-medium">
                      {t('aid.fields.visibility')}
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {VISIBILITIES.map((visibility) => (
                        <label
                          key={visibility}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 has-checked:border-primary has-checked:bg-primary-soft"
                        >
                          <input
                            type="radio"
                            name="visibility"
                            className="mt-0.5 size-4 shrink-0 accent-primary"
                            checked={field.state.value === visibility}
                            onChange={() => field.handleChange(visibility)}
                          />
                          <span>
                            {t(`aid.visibility.${visibility}`)}
                            <span className="block text-xs text-muted-foreground">
                              {t(`aid.form.visibilityHint.${visibility}`)}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
              </form.Field>
              <form.Field name="notes">
                {(field) => (
                  <FieldFrame
                    label={t('aid.fields.notes')}
                    className="shell:col-span-2"
                    errors={field.state.meta.errors}
                  >
                    {(control) => (
                      <Textarea
                        {...control}
                        name="notes"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                      />
                    )}
                  </FieldFrame>
                )}
              </form.Field>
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
      </div>
      <Card className="shell:sticky shell:top-4">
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

import { useMutation } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Clock, Eye, Loader2, Plus, Search, SquarePen, UserSearch } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { lookup, type LookupResult } from '@/indigents/api'
import { FlagBadge, IndigentStatusBadge } from '@/indigents/badges'
import { nationalId } from '@/indigents/schemas'
import { errorKey } from '@/lib/error-key'
import { localName } from '@/lib/local-name'
import { ageOn, cleanNationalId } from '@/lib/national-id'

export const Route = createFileRoute('/_app/charity/search/')({ component: SearchPage })

function SearchPage() {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string>()
  const search = useMutation({
    mutationFn: lookup,
    onError: (error) => toast.error(t(errorKey(error))),
  })

  return (
    <>
      <Card>
        <CardContent>
          <form
            noValidate
            className="flex flex-col gap-3 sm:flex-row sm:items-start"
            onSubmit={(e) => {
              e.preventDefault()
              const checked = nationalId.safeParse(text)
              setProblem(checked.error?.issues[0].message)
              if (checked.success) search.mutate(cleanNationalId(text))
              else search.reset()
            }}
          >
            <FormField
              fieldClassName="flex-1 sm:max-w-120"
              label={t('indigents.fields.nationalId')}
              hint={t('search.hint')}
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={text}
              onValueChange={setText}
              errors={[{ message: problem }]}
            />
            <Button type="submit" className="sm:mt-6" disabled={search.isPending}>
              {search.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Search />}
              {t('search.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
      <div aria-live="polite">
        {search.data && <Result found={search.data} nationalId={search.variables} />}
      </div>
    </>
  )
}

function Result({ found, nationalId }: { found: LookupResult; nationalId: string }) {
  const { t } = useTranslation()

  if (found.result === 'found') {
    const { indigent: person } = found
    return (
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold">{person.fullName}</h3>
              <IndigentStatusBadge status={person.status} />
              {person.isFlagged && <FlagBadge />}
            </div>
            <p className="text-muted-foreground">
              {[
                person.nationalId,
                t(`indigents.gender.${person.gender}`),
                t('indigents.age', { count: ageOn(person.birthDate) }),
                person.district && localName(person.district),
                ...person.types.map(localName),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <Button asChild>
            <Link to="/charity/search/$indigentId" params={{ indigentId: person.id }}>
              <Eye />
              {t('search.open')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (found.result === 'none') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="rounded-full bg-muted p-5 text-muted-foreground">
            <UserSearch className="size-8" aria-hidden />
          </span>
          <h3 className="text-base font-semibold">{t('search.none.title')}</h3>
          <p className="max-w-130 text-muted-foreground">{t('search.none.text')}</p>
          <Button asChild>
            {/* In the history state, so the ID never shows in the address */}
            <Link to="/charity/search/new" state={{ nationalId }}>
              <Plus />
              {t('search.none.add')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const toComplete = found.result === 'changes_requested'
  return (
    <Alert variant={toComplete ? 'warning' : 'info'}>
      {toComplete ? <SquarePen /> : <Clock />}
      <AlertDescription>
        {t(`search.${found.result}`)}{' '}
        {found.requestId && (
          <Link to="/charity/requests/$requestId" params={{ requestId: found.requestId }}>
            {t('search.openRequest')}
          </Link>
        )}
      </AlertDescription>
    </Alert>
  )
}

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { CircleCheck, Download, Loader2, TriangleAlert, Upload } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { charityOptionsQuery } from '@/charities/api'
import { FieldFrame } from '@/components/field-frame'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { checkImport, registryKey, runImport } from '@/indigents/api'
import { ImportReport } from '@/indigents/import-report'
import { errorKey } from '@/lib/error-key'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'

export const Route = createFileRoute('/_app/admin/indigents/import')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.import'),
  loader: ({ context }) => context.queryClient.ensureQueryData(charityOptionsQuery),
  component: ImportPage,
})

/** Choosing a file checks it; nothing is added until the second button (FR-C11). */
function ImportPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: charities } = useSuspenseQuery(charityOptionsQuery)
  const [file, setFile] = useState<File>()
  const [charityId, setCharityId] = useState('')
  const [consent, setConsent] = useState(false)
  const consentId = useId()
  const check = useMutation({ mutationFn: checkImport })
  const run = useMutation({
    mutationFn: (chosen: File) => runImport(chosen, charityId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: registryKey }),
  })

  if (run.data) {
    return (
      <>
        <PageHeader title={t('import.title')} back={{ to: '/admin/indigents' }} />
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>
            {t('import.done', { count: run.data.accepted, shown: formatNumber(run.data.accepted) })}
          </AlertDescription>
        </Alert>
        <ImportReport result={run.data} finished />
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/admin/indigents">{t('import.toList')}</Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              run.reset()
              check.reset()
              setFile(undefined)
              setConsent(false)
            }}
          >
            {t('import.another')}
          </Button>
        </div>
      </>
    )
  }

  const accepted = check.data?.accepted ?? 0
  const error = run.error ?? check.error
  return (
    <>
      <PageHeader title={t('import.title')} back={{ to: '/admin/indigents' }} />
      <Card>
        <CardHeader>
          <CardTitle>{t('import.template')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-muted-foreground">{t('import.templateText')}</p>
          <div className="flex flex-wrap gap-3">
            {(['xlsx', 'csv'] as const).map((format) => (
              <Button key={format} variant="outline" asChild>
                <a href={`/api/indigents/import/template/${format}`} download>
                  <Download />
                  {t(`import.${format}`)}
                </a>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('import.upload')}</CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-4 shell:grid-cols-2">
          <FieldFrame label={t('import.file')} hint={t('import.fileHint')} required>
            {(control) => (
              <Input
                {...control}
                type="file"
                accept=".xlsx,.csv"
                disabled={run.isPending}
                className="py-1.5"
                onChange={(e) => {
                  const chosen = e.target.files?.[0]
                  setFile(chosen)
                  run.reset()
                  check.reset()
                  if (chosen) check.mutate(chosen)
                }}
              />
            )}
          </FieldFrame>
          <FieldFrame label={t('import.charity')} hint={t('import.charityHint')}>
            {(control) => (
              <NativeSelect
                {...control}
                value={charityId}
                onChange={(e) => setCharityId(e.target.value)}
              >
                <option value="">{t('import.noCharity')}</option>
                {charities.map((charity) => (
                  <option key={charity.id} value={charity.id}>
                    {localName(charity)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FieldFrame>
        </CardContent>
      </Card>
      {check.isPending && (
        <p role="status" className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {t('import.checking')}
        </p>
      )}
      {error && (
        <Alert variant="danger">
          <TriangleAlert />
          <AlertDescription>{t(errorKey(error))}</AlertDescription>
        </Alert>
      )}
      {check.data && <ImportReport result={check.data} />}
      {file && accepted > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <label htmlFor={consentId} className="flex items-start gap-3">
              <input
                id={consentId}
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-primary"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>{t('import.consent')}</span>
            </label>
            <Button
              className="self-start"
              disabled={!consent || run.isPending}
              onClick={() => run.mutate(file)}
            >
              {run.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Upload />}
              {t('import.submit', { count: accepted, shown: formatNumber(accepted) })}
            </Button>
          </CardContent>
        </Card>
      )}
    </>
  )
}

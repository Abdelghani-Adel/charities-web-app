import { createFileRoute, type LinkProps, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { RecordAid } from '@/aid/record-aid'
import { PageHeader } from '@/components/page-header'
import { indigentQuery } from '@/indigents/api'

export const Route = createFileRoute('/_app/charity/aid/new')({
  // The person whose file it was started from
  validateSearch: z.object({ for: z.uuid().optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ id: search.for }),
  loader: ({ context, deps }) =>
    deps.id ? context.queryClient.ensureQueryData(indigentQuery(deps.id)) : undefined,
  component: RecordAidPage,
})

function RecordAidPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const person = Route.useLoaderData()
  const [round, setRound] = useState(0)
  const back: LinkProps = person
    ? { to: '/charity/indigents/$indigentId', params: { indigentId: person.id } }
    : { to: '/charity/aid' }
  return (
    <>
      <PageHeader title={t('aid.record')} back={back} />
      <RecordAid
        key={`${person?.id}-${round}`}
        person={person}
        back={back}
        onAgain={() => {
          setRound(round + 1)
          void navigate({ to: '/charity/aid/new' })
        }}
      />
    </>
  )
}

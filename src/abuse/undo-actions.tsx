import { FlagOff, Undo2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { ReasonDialog } from '@/components/reason-dialog'
import { Button } from '@/components/ui/button'
import { registryKey } from '@/indigents/api'
import { api } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { abuseKey } from './api'

/** Takes the flag off a person; their confirmed reports stay in the file (FR-E4). */
export function ClearFlagButton({ person }: { person: { id: string; fullName: string } }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const clear = useAction({
    run: (reason: string) => api.post(`/indigents/${person.id}/clear-flag`, { reason }),
    refresh: registryKey,
    done: 'abuse.clearFlag.done',
    onDone: () => setOpen(false),
  })
  return (
    <Can permission="abuse.moderate">
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FlagOff />
        {t('abuse.clearFlag.action')}
      </Button>
      {open && (
        <ReasonDialog
          title={t('abuse.clearFlag.title', { name: person.fullName })}
          description={t('abuse.clearFlag.text')}
          hint={t('abuse.clearFlag.hint')}
          submit={t('abuse.clearFlag.action')}
          pending={clear.isPending}
          onSubmit={clear.mutate}
          onClose={() => setOpen(false)}
        />
      )}
    </Can>
  )
}

/** For a report confirmed by mistake: hides it from other charities again. */
export function WithdrawReportButton({ id }: { id: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const withdraw = useAction({
    run: (note: string) => api.post(`/abuse-reports/${id}/withdraw`, { note }),
    refresh: abuseKey,
    done: 'abuse.withdraw.done',
    onDone: () => {
      setOpen(false)
      // The person's flag may have gone with it
      void queryClient.invalidateQueries({ queryKey: registryKey })
    },
  })
  return (
    <div>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Undo2 />
        {t('abuse.withdraw.action')}
      </Button>
      {open && (
        <ReasonDialog
          title={t('abuse.withdraw.title')}
          description={t('abuse.withdraw.text')}
          hint={t('abuse.withdraw.hint')}
          submit={t('abuse.withdraw.action')}
          pending={withdraw.isPending}
          onSubmit={withdraw.mutate}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

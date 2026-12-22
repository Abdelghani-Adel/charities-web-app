import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { CloudOff, Loader2, SearchX, ShieldX, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ForbiddenError } from '@/auth/access'
import { Button } from '@/components/ui/button'
import { hasCode } from '@/lib/api'

function StatusPage({
  icon: Icon,
  kind,
  children,
}: {
  icon: LucideIcon
  kind: 'forbidden' | 'network' | 'unexpected' | 'notFound'
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-[60svh] flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="rounded-full bg-card p-5 text-muted-foreground">
        <Icon className="size-8" aria-hidden />
      </span>
      <h1 className="text-xl font-bold">{t(`status.${kind}.title`)}</h1>
      <p className="max-w-md text-muted-foreground">{t(`status.${kind}.text`)}</p>
      {children}
    </div>
  )
}

function HomeButton() {
  const { t } = useTranslation()
  return (
    <Button asChild>
      <Link to="/">{t('status.home')}</Link>
    </Button>
  )
}

export function ErrorPage({ error }: ErrorComponentProps) {
  const { t } = useTranslation()
  const router = useRouter()

  if (error instanceof ForbiddenError || hasCode(error, 'FORBIDDEN')) {
    return (
      <StatusPage icon={ShieldX} kind="forbidden">
        <HomeButton />
      </StatusPage>
    )
  }
  // A bad id in the address is refused as invalid; to the reader it is a missing page
  if (hasCode(error, 'NOT_FOUND', 'VALIDATION_FAILED')) return <NotFoundPage />
  const offline = hasCode(error, 'NETWORK')
  return (
    <StatusPage icon={offline ? CloudOff : TriangleAlert} kind={offline ? 'network' : 'unexpected'}>
      <Button onClick={() => void router.invalidate()}>{t('status.retry')}</Button>
    </StatusPage>
  )
}

export function NotFoundPage() {
  return (
    <StatusPage icon={SearchX} kind="notFound">
      <HomeButton />
    </StatusPage>
  )
}

export function PendingPage() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex min-h-[60svh] flex-1 items-center justify-center">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}

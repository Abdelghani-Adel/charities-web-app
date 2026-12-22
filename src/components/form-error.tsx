import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { errorKey } from '@/lib/error-key'

/** Why the API refused a form, above its buttons. */
export function FormError({ error }: { error: Error | null }) {
  const { t } = useTranslation()
  if (!error) return null
  return (
    <Alert variant="danger">
      <TriangleAlert />
      <AlertDescription>{t(errorKey(error))}</AlertDescription>
    </Alert>
  )
}

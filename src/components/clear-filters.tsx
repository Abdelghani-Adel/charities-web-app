import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/** Beside a list's filters, while any of them is set. */
export function ClearFilters({ shown, onClear }: { shown: boolean; onClear: () => void }) {
  const { t } = useTranslation()
  if (!shown) return null
  return (
    <Button variant="ghost" className="self-start" onClick={onClear}>
      <X />
      {t('common.clearFilters')}
    </Button>
  )
}

import { useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FieldFrame, type FieldErrors } from '@/components/field-frame'
import { NativeSelect } from '@/components/ui/native-select'
import { localName } from '@/lib/local-name'
import { listsQuery, offered } from './api'

/** Chooses an area from the managed list. */
export function DistrictField({
  initial,
  hint,
  value,
  onValueChange,
  onBlur,
  errors,
}: {
  /** The area on record, offered even when it has been switched off */
  initial: string[]
  hint?: string
  value: string
  onValueChange: (id: string) => void
  onBlur: () => void
  errors: FieldErrors
}) {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  return (
    <FieldFrame label={t('lists.area')} hint={hint} errors={errors} required>
      {(control) => (
        <NativeSelect
          {...control}
          name="districtId"
          required
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onBlur={onBlur}
        >
          <option value="">{t('lists.choose')}</option>
          {offered(lists.districts, initial).map((district) => (
            <option key={district.id} value={district.id}>
              {localName(district)}
            </option>
          ))}
        </NativeSelect>
      )}
    </FieldFrame>
  )
}

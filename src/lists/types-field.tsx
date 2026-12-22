import { useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckGroup } from '@/components/check-group'
import type { FieldErrors } from '@/components/field-frame'
import { localName } from '@/lib/local-name'
import { listsQuery, offered } from './api'

/** Chooses one or more indigent types from the managed list. */
export function TypesField({
  initial,
  value,
  onValueChange,
  errors,
}: {
  /** Types on record, offered even when they have been switched off */
  initial: string[]
  value: string[]
  onValueChange: (ids: string[]) => void
  errors: FieldErrors
}) {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  return (
    <CheckGroup
      label={t('lists.types')}
      required
      options={offered(lists.indigentTypes, initial).map((type) => ({
        value: type.id,
        label: localName(type),
      }))}
      value={value}
      onValueChange={onValueChange}
      errors={errors}
    />
  )
}

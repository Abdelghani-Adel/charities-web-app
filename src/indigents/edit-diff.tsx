import { useTranslation } from 'react-i18next'
import type { EditRequest } from './api'
import { ChangeTable, ReasonCard } from './change-table'
import { factOf } from './edit-fields'
import { FactValue } from './indigent-facts'

/** What a charity asks to change about a person, and why (FR-C5). */
export function EditDiff({ request }: { request: EditRequest }) {
  const { t } = useTranslation()
  return (
    <>
      <ChangeTable
        request={request}
        value={(field, side) => <FactValue fact={factOf(field)} data={request[side]} />}
      />
      <ReasonCard title={t('edit.reason')} reason={request.reason} />
    </>
  )
}

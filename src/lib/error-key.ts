import i18n from '@/i18n'
import { ApiError } from './api'

/** The i18n key of the message to show for a failed API call. */
export function errorKey(error: unknown): string {
  if (!(error instanceof ApiError)) return 'errors.INTERNAL'
  if (error.code === 'WEAK_PASSWORD') {
    const reason = (error.details as { reason?: string } | undefined)?.reason
    const key = `validation.weakPassword.${reason}`
    if (i18n.exists(key)) return key
  }
  if (error.code === 'CONFLICT') {
    const field = (error.details as { field?: string } | undefined)?.field
    const key = `validation.taken.${field}`
    if (i18n.exists(key)) return key
  }
  if (error.code === 'BAD_FILE') {
    const reason = (error.details as { reason?: string } | undefined)?.reason
    const key = `validation.file.${reason}`
    if (i18n.exists(key)) return key
  }
  const key = `errors.${error.code}`
  return i18n.exists(key) ? key : 'errors.INTERNAL'
}

import { cn } from 'cn'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Label } from '@/components/ui/label'

/** Validation errors; their messages are i18n keys */
export type FieldErrors = readonly ({ message?: string } | undefined)[]

/** Label, hint and first error around a control, linked together for screen readers. */
export function FieldFrame({
  label,
  hint,
  errors,
  required,
  className,
  children,
}: {
  label: string
  hint?: string
  errors?: FieldErrors
  required?: boolean
  className?: string
  /** Renders the control with the given attributes */
  children: (control: {
    id: string
    'aria-required': true | undefined
    'aria-invalid': true | undefined
    'aria-describedby': string | undefined
  }) => ReactNode
}) {
  const { t } = useTranslation()
  const id = useId()
  const noteId = `${id}-note`
  const error = errors?.find((e) => e?.message)?.message

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id} className="gap-1">
        {label}
        {required && <span aria-hidden>*</span>}
      </Label>
      {children({
        id,
        'aria-required': required || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} role="alert" className="text-xs font-medium text-destructive">
          {t(error)}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

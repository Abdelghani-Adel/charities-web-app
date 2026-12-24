import { cn } from 'cn'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { FieldErrors } from './field-frame'

/** Several choices from a short list, as checkboxes. */
export function CheckGroup<T extends string>({
  label,
  required,
  options,
  value,
  onValueChange,
  errors,
  className,
}: {
  label: string
  required?: boolean
  options: { value: T; label: string; hint?: string }[]
  value: readonly T[]
  onValueChange: (value: T[]) => void
  errors?: FieldErrors
  /** For the options, such as a column */
  className?: string
}) {
  const { t } = useTranslation()
  const noteId = useId()
  const error = errors?.find((e) => e?.message)?.message
  return (
    <fieldset aria-describedby={error ? noteId : undefined}>
      <legend className="mb-2 text-sm leading-none font-medium">
        {label}
        {required && <span aria-hidden> *</span>}
        {/* A group cannot be marked as required, so its name says it */}
        {required && <span className="sr-only"> ({t('common.required')})</span>}
      </legend>
      <div className={cn('flex flex-wrap gap-2', className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-card px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary-soft"
          >
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              aria-invalid={error ? true : undefined}
              checked={value.includes(option.value)}
              onChange={(e) =>
                onValueChange(
                  e.target.checked
                    ? [...value, option.value]
                    : value.filter((v) => v !== option.value),
                )
              }
            />
            <span>
              {option.label}
              {option.hint && (
                <span className="block text-xs text-muted-foreground">{option.hint}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={noteId} role="alert" className="mt-2 text-xs font-medium text-destructive">
          {t(error)}
        </p>
      )}
    </fieldset>
  )
}

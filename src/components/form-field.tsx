import { Eye, EyeOff } from 'lucide-react'
import { cn } from 'cn'
import { useId, useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface FormFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'value' | 'onChange'> {
  label: string
  hint?: string
  value: string
  onValueChange: (value: string) => void
  /** Offered while typing; any other text is still accepted */
  suggestions?: readonly string[]
  /** For the wrapper, such as a column span */
  fieldClassName?: string
  /** Validation errors; their messages are i18n keys */
  errors?: readonly ({ message?: string } | undefined)[]
}

/** Label, input, hint and first error, linked together for screen readers. */
export function FormField({
  label,
  hint,
  value,
  onValueChange,
  errors,
  type = 'text',
  className,
  required,
  suggestions,
  fieldClassName,
  ...props
}: FormFieldProps) {
  const { t } = useTranslation()
  const id = useId()
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  const error = errors?.find((e) => e?.message)?.message
  const noteId = `${id}-note`

  return (
    <div className={cn('flex flex-col gap-2', fieldClassName)}>
      <Label htmlFor={id} className="gap-1">
        {label}
        {required && <span aria-hidden>*</span>}
      </Label>
      <div className="relative">
        <Input
          {...props}
          required={required}
          list={suggestions && `${id}-list`}
          id={id}
          type={isPassword && shown ? 'text' : type}
          className={isPassword ? `ltr:pr-10 rtl:pl-10 ${className ?? ''}` : className}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? noteId : undefined}
        />
        {suggestions && (
          <datalist id={`${id}-list`}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        )}
        {isPassword && (
          <button
            type="button"
            className="absolute inset-y-0 end-0 flex w-10 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={t(shown ? 'common.hidePassword' : 'common.showPassword')}
            onClick={() => setShown(!shown)}
          >
            {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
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

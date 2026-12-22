import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldFrame, type FieldErrors } from '@/components/field-frame'
import { Input } from '@/components/ui/input'

interface FormFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'value' | 'onChange'> {
  label: string
  hint?: string
  value: string
  onValueChange: (value: string) => void
  /** Offered while typing; any other text is still accepted */
  suggestions?: readonly string[]
  /** For the wrapper, such as a column span */
  fieldClassName?: string
  errors?: FieldErrors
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
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'

  return (
    <FieldFrame
      label={label}
      hint={hint}
      errors={errors}
      required={required}
      className={fieldClassName}
    >
      {(control) => (
        <div className="relative">
          <Input
            {...props}
            {...control}
            required={required}
            list={suggestions && `${control.id}-list`}
            type={isPassword && shown ? 'text' : type}
            className={isPassword ? `ltr:pr-10 rtl:pl-10 ${className ?? ''}` : className}
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
          />
          {suggestions && (
            <datalist id={`${control.id}-list`}>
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
      )}
    </FieldFrame>
  )
}

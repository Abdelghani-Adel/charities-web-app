import { useForm } from '@tanstack/react-form'
import { aidSchema, type AidValues } from './schemas'

/** The details of an aid, for recording it and for correcting it. */
export const useAidForm = (defaultValues: AidValues, onSubmit: (values: AidValues) => void) =>
  useForm({
    defaultValues,
    validators: { onSubmit: aidSchema },
    onSubmit: ({ value }) => onSubmit(value),
  })
export type AidForm = ReturnType<typeof useAidForm>

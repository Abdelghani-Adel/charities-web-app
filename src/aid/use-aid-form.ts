import { useForm } from '@tanstack/react-form'
import { sendOnce } from '@/lib/send-once'
import { aidSchema, type AidValues } from './schemas'

/** The details of an aid, for recording it and for correcting it. Return the save, so that a second press waits. */
export const useAidForm = (defaultValues: AidValues, onSubmit: (values: AidValues) => unknown) =>
  useForm({
    defaultValues,
    validators: { onSubmit: aidSchema },
    onSubmit: sendOnce(onSubmit),
  })
export type AidForm = ReturnType<typeof useAidForm>

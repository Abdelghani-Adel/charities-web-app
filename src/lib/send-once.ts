const sending = new WeakSet<object>()

/**
 * For a form's `onSubmit`: a second press does nothing while the first is still on its way. The
 * button is only disabled once the values were checked, and the form itself lets both through.
 */
export const sendOnce =
  <T>(send: (value: T) => unknown) =>
  async ({ value, formApi }: { value: T; formApi: object }) => {
    if (sending.has(formApi)) return
    sending.add(formApi)
    try {
      await send(value)
    } catch {
      // The mutation shows it
    } finally {
      sending.delete(formApi)
    }
  }

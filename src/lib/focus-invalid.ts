/**
 * Submits a form, then takes the user to the first field with an error. On a
 * long form it is often off screen, where the button seems to do nothing.
 */
export async function submitAndShowErrors(element: HTMLFormElement, submit: () => Promise<unknown>) {
  await submit()
  // The errors are drawn in the next frame
  requestAnimationFrame(() => {
    const field = element.querySelector<HTMLElement>('[aria-invalid=true]')
    field?.focus({ preventScroll: true })
    // In the middle: the label is above the field and the error below it
    field?.scrollIntoView({ block: 'center' })
  })
}

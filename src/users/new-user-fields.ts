/** Inputs for a new account; labels are users.form.<name>. */
export const NEW_USER_FIELDS = [
  { name: 'fullName' },
  { name: 'phone', type: 'tel' },
  { name: 'username', hint: 'users.form.usernameHint', autoCapitalize: 'none' },
  {
    name: 'password',
    type: 'password',
    hint: 'users.form.passwordHint',
    autoComplete: 'new-password',
  },
] as const

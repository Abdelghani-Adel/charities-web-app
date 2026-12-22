import { z } from 'zod'
import { newPassword } from '@/auth/password-schema'
import { phone, requiredText, username } from '@/lib/fields'

/** Contact details that may be corrected later. */
export const editUserSchema = z.object({ fullName: requiredText(200), phone })
export type EditUserValues = z.infer<typeof editUserSchema>

/** A new account with its temporary password. */
export const newUserSchema = editUserSchema
  .extend({ username, password: z.string() })
  .superRefine((user, ctx) => {
    const result = newPassword(user.username).safeParse(user.password)
    if (!result.success)
      ctx.addIssue({
        code: 'custom',
        path: ['password'],
        message: result.error.issues[0].message,
      })
  })
export type NewUserValues = z.infer<typeof newUserSchema>

export const emptyUser: NewUserValues = { fullName: '', phone: '', username: '', password: '' }

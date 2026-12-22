import { z } from 'zod'

/** The API's password rule (backend-core: auth/password.service.ts), so mistakes show before sending. */
export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 200

/** A new password for `username`. */
export const newPassword = (username: string) =>
  z
    .string()
    .min(PASSWORD_MIN_LENGTH, 'validation.weakPassword.too_short')
    .max(PASSWORD_MAX_LENGTH, 'validation.weakPassword.too_long')
    .refine(
      (v) => v.trim().toLowerCase() !== username.trim().toLowerCase(),
      'validation.weakPassword.same_as_username',
    )

const confirmed = {
  check: (v: { newPassword: string; confirmPassword: string }) =>
    !v.confirmPassword || v.newPassword === v.confirmPassword,
  error: { path: ['confirmPassword'], message: 'validation.confirmMismatch' },
}

/** For setting someone else's password. */
export const resetPasswordSchema = (username: string) =>
  z
    .object({
      newPassword: newPassword(username),
      confirmPassword: z.string().min(1, 'validation.confirmRequired'),
    })
    .refine(confirmed.check, confirmed.error)

/** For changing your own password. */
export const passwordSchema = (username: string) =>
  z
    .object({
      currentPassword: z.string().min(1, 'validation.currentPasswordRequired'),
      newPassword: newPassword(username),
      confirmPassword: z.string().min(1, 'validation.confirmRequired'),
    })
    .refine((v) => v.newPassword !== v.currentPassword, {
      path: ['newPassword'],
      message: 'validation.weakPassword.same_as_current',
    })
    .refine(confirmed.check, confirmed.error)

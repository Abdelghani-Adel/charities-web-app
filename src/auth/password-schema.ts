import { z } from 'zod'

/** The API's password rule (backend-core: auth/password.service.ts), so mistakes show before sending. */
export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 200

export const passwordSchema = (username: string) =>
  z
    .object({
      currentPassword: z.string().min(1, 'validation.currentPasswordRequired'),
      newPassword: z
        .string()
        .min(PASSWORD_MIN_LENGTH, 'validation.weakPassword.too_short')
        .max(PASSWORD_MAX_LENGTH, 'validation.weakPassword.too_long')
        .refine(
          (v) => v.trim().toLowerCase() !== username.toLowerCase(),
          'validation.weakPassword.same_as_username',
        ),
      confirmPassword: z.string().min(1, 'validation.confirmRequired'),
    })
    .refine((v) => v.newPassword !== v.currentPassword, {
      path: ['newPassword'],
      message: 'validation.weakPassword.same_as_current',
    })
    .refine((v) => !v.confirmPassword || v.newPassword === v.confirmPassword, {
      path: ['confirmPassword'],
      message: 'validation.confirmMismatch',
    })

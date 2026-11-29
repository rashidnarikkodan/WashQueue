import z from "zod"

const preprocessBoolean = (val: unknown) => {
  if (typeof val === "string") {
    if (val === "true" || val === "1") return true
    if (val === "false" || val === "0") return false
  }
  return val
}

export const updateUserSchema = z.object({
  isBlocked: z.preprocess(preprocessBoolean, z.boolean().optional()),
  name: z.string().trim().min(1, "Name cannot be empty").optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().optional(),
  avatar: z.string().optional(),
  removeAvatar: z.preprocess(preprocessBoolean, z.boolean().optional()),
  isVerified: z.preprocess(preprocessBoolean, z.boolean().optional()),
})

import { authApi } from "@/shared/apis/auth.api"
import { usersApi } from "@/shared/apis/users.api"
import { handleApiError } from "@/shared/utils/handleApiError"
import { invalidateCache } from "@/shared/utils/requestCache"
import type { UserProfile, UpdateProfileInput, ProfileStats } from "../types"

export const profileApi = {
  getProfileBundle: async (): Promise<{ profile: UserProfile; stats: ProfileStats }> => {
    try {
      return await usersApi.getMyProfile()
    } catch (error) {
      throw handleApiError(error, "Failed to load user profile")
    }
  },

  updateProfile: async (userId: string, input: UpdateProfileInput): Promise<UserProfile> => {
    try {
      const updatedUser = await usersApi.updateUser(userId, {
        name: input.name,
        phone: input.phone,
        avatarFile: input.avatarFile,
        removeAvatar: input.removeAvatar,
      })

      invalidateCache("users:me:profile")
      invalidateCache("auth:me")
      const currentAuthUser = await authApi.me().catch(() => null)

      return {
        id: userId,
        name: input.name || updatedUser?.name || currentAuthUser?.name || "User",
        email: updatedUser?.email || currentAuthUser?.email || "",
        phone: input.phone ?? updatedUser?.phone ?? currentAuthUser?.phone,
        role: updatedUser?.role || currentAuthUser?.role || "customer",
        avatar:
          updatedUser?.avatar !== undefined
            ? updatedUser.avatar
            : input.removeAvatar
              ? ""
              : input.avatar || currentAuthUser?.avatar,
        isVerified: updatedUser?.isVerified ?? currentAuthUser?.isVerified ?? true,
        createdAt: updatedUser?.createdAt || currentAuthUser?.createdAt || "",
        authProvider: updatedUser?.authProvider || currentAuthUser?.authProvider || "local",
      }
    } catch (error) {
      throw handleApiError(error, "Failed to update profile")
    }
  },
}

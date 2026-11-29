import { User as UserModel, IUser } from "../model/user.model"
import { User } from "../../domain/entities/User"
import { UserMapper } from "../mappers/user.mapper"
import { IUserRepository } from "../../domain/repositories/user.repository"
import { GetUsersQuery, GetUsersResponse } from "../../application/dto/get-users.dto"
import { buildPaginationMeta, getPagination } from "@/shared/utils/pagination"
import { ROLE, type RoleType } from "@/shared/constants/role.constants"
import { BaseRepository } from "@/shared/infrastructure/database/repository/base.repository"

export class UserRepository extends BaseRepository<User, IUser> implements IUserRepository {
  constructor() {
    super(UserModel, new UserMapper())
  }

  async findByEmail(email: string): Promise<User | null> {
    const userDoc = await this.model.findOne({ email: email.toLowerCase() }).exec()
    return userDoc ? this.mapper.toDomain(userDoc) : null
  }
  async recordLoginSuccess(
    userId: string,
    hashedRefreshToken: string,
    timestamp: Date
  ): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          refreshToken: hashedRefreshToken,
          lastLoginAt: timestamp,
        },
      }
    ).exec()
  }

  async verifyUserAndSaveSession(userId: string, hashedRefreshToken: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          isVerified: true,
          refreshToken: hashedRefreshToken,
        },
      }
    ).exec()
  }

  async updateRefreshToken(userId: string, hashedRefreshToken: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          refreshToken: hashedRefreshToken,
        },
      }
    ).exec()
  }

  async clearRefreshToken(userId: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          refreshToken: "",
        },
      }
    ).exec()
  }

  async resetPassword(userId: string, passwordHash: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          password: passwordHash,
          isVerified: true,
        },
      }
    ).exec()
  }

  async updateRole(userId: string, role: RoleType): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          role,
        },
      }
    ).exec()
  }

  async getAllUsers(query: GetUsersQuery): Promise<GetUsersResponse> {
    const { page, limit, search, role, isBlocked, isVerified, approvalStatus, sortBy, sortOrder } =
      query

    const filter: Record<string, unknown> = {}

    if (approvalStatus) {
      const { Owner: OwnerModel } = await import("@/modules/owner/infrastructure/model/owner.model")
      if (approvalStatus === "approved") {
        const approvedOwners = await OwnerModel.find({ isVerified: true }, { userId: 1 })
          .lean()
          .exec()
        const approvedUserIds = approvedOwners.map((o) => o.userId)
        filter._id = { $in: approvedUserIds }
      } else if (approvalStatus === "pending") {
        const pendingOwners = await OwnerModel.find(
          { isVerified: { $ne: true }, onboardingStep: { $gte: 3 } },
          { userId: 1 }
        )
          .lean()
          .exec()
        const pendingUserIds = pendingOwners.map((o) => o.userId)
        filter._id = { $in: pendingUserIds }
      } else if (approvalStatus === "draft") {
        const nonDraftOwners = await OwnerModel.find(
          { $or: [{ isVerified: true }, { onboardingStep: { $gte: 3 } }] },
          { userId: 1 }
        )
          .lean()
          .exec()
        const nonDraftUserIds = nonDraftOwners.map((o) => o.userId)
        filter._id = { $nin: nonDraftUserIds }
      }
    } else if (typeof isVerified === "boolean") {
      filter.isVerified = isVerified
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ]
    }

    if (role) {
      filter.role = role
    }

    if (typeof isBlocked === "boolean") {
      filter.isBlocked = isBlocked
    }

    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    }

    const { skip } = getPagination({ page, limit })

    const [users, total, totalAll, active, blocked, owners] = await Promise.all([
      UserModel.find(filter).sort(sort).skip(skip).limit(limit).select("-password").lean().exec(),

      UserModel.countDocuments(filter).exec(),
      UserModel.countDocuments({}).exec(),
      UserModel.countDocuments({ isBlocked: false }).exec(),
      UserModel.countDocuments({ isBlocked: true }).exec(),
      UserModel.countDocuments({ role: ROLE.OWNER }).exec(),
    ])

    const paginationMetaData = buildPaginationMeta({
      total,
      page,
      limit,
    })

    const domainUsers = users.map((user) => UserMapper.toUserSummaryDto(this.mapper.toDomain(user)))

    const { Owner: OwnerModel } = await import("@/modules/owner/infrastructure/model/owner.model")
    const ownerUserIds = domainUsers.filter((u) => u.role === ROLE.OWNER).map((u) => u.id)
    if (ownerUserIds.length > 0) {
      const ownersList = await OwnerModel.find({ userId: { $in: ownerUserIds } })
        .lean()
        .exec()
      const ownersMap = new Map(ownersList.map((o) => [o.userId.toString(), o]))

      domainUsers.forEach((u) => {
        if (u.role === ROLE.OWNER) {
          const ownerDoc = ownersMap.get(u.id)
          u.isVerified = ownerDoc ? (ownerDoc.isVerified ?? false) : false
          u.onboardingStep = ownerDoc ? (ownerDoc.onboardingStep ?? 1) : 1
          if (ownerDoc) {
            u.onboardingDetails = {
              fullName: ownerDoc.legalFullName,
              businessName: ownerDoc.businessName,
              phone: ownerDoc.phone,
              whatsapp: ownerDoc.whatsapp,
              gstNumber: ownerDoc.gstNumber,
              idProofType: ownerDoc.idProofType,
              idProofUrl: ownerDoc.idProofUrl,
              businessLicenseUrl: ownerDoc.businessLicenseUrl,
              gstCertificateUrl: ownerDoc.gstCertificateUrl,
              accountHolderName: ownerDoc.accountHolderName,
              bankName: ownerDoc.bankName,
              accountNumber: ownerDoc.accountNumber,
              ifscCode: ownerDoc.ifscCode,
              bankProofUrl: ownerDoc.bankProofUrl,
              rejectionReason: ownerDoc.rejectionReason,
            }
          }
        }
      })
    }

    return {
      users: domainUsers,
      pagination: paginationMetaData,
      stats: {
        total: totalAll,
        active,
        blocked,
        owners,
      },
    }
  }

  async toggleBookmark(userId: string, stationId: string): Promise<User | null> {
    const userDoc = await UserModel.findById(userId).exec()
    if (!userDoc) return null

    if (!userDoc.bookmarks) {
      userDoc.bookmarks = []
    }

    const index = userDoc.bookmarks.indexOf(stationId)
    if (index > -1) {
      userDoc.bookmarks.splice(index, 1)
    } else {
      userDoc.bookmarks.push(stationId)
    }

    await userDoc.save()
    return this.mapper.toDomain(userDoc)
  }
}

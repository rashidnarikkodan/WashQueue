import { Types } from "mongoose"
import { IUserRepository } from "../../domain/repositories/user.repository"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import { ROLE } from "@/shared/constants/role.constants"
import { User as UserModel } from "../../infrastructure/model/user.model"
import { StationModel } from "@/modules/station/infrastructure/models/station.model"
import { StationStatus } from "@/modules/station/domain/entities/Station"
import { ManagerAssignmentModel } from "@/modules/manager/infrastructure/models/manager-assignment.model"
import { ManagerAssignmentStatus } from "@/modules/manager/domain/entities/ManagerAssignment"
import { SettlementModel } from "@/modules/settlement/infrastructure/models/settlement.model"
import { BookingModel } from "@/modules/booking/infrastructure/models/booking.model"
import { BookingStatus } from "@/modules/booking/domain/entities/Booking"
import { VehicleModel } from "@/modules/vehicle/infrastructure/models/vehicle.model"
import { IssueModel } from "@/modules/issue/infrastructure/models/issue.model"
import { IssueStatus } from "@/modules/issue/domain/value-objects/issue-status.vo"
import { IGetMyProfileUseCase, MyProfileBundleDto } from "../interfaces/user-usecases.interfaces"

export class GetMyProfileUseCase implements IGetMyProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly ownerRepository: IOwnerRepository
  ) {}

  async execute(userId: string): Promise<MyProfileBundleDto> {
    const user = await this.userRepository.findById(userId)
    if (!user) {
      throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND)
    }

    const profile: MyProfileBundleDto["profile"] = {
      id: user.id ?? userId,
      name: user.name || "User",
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      isVerified: user.isVerified ?? false,
      createdAt: user.createdAt ? user.createdAt.toISOString() : "",
      updatedAt: user.updatedAt ? user.updatedAt.toISOString() : undefined,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : undefined,
      authProvider: user.authProvider || "local",
      walletBalance: user.walletBalance ?? 0,
    }

    const stats: MyProfileBundleDto["stats"] = {
      totalBookings: 0,
      favoriteStations: 0,
      vehiclesAdded: 0,
    }

    if (user.role === ROLE.OWNER) {
      const owner = await this.ownerRepository.findByUserId(userId)
      const ownerId = owner?.id

      if (owner) {
        profile.legalFullName = owner.legalFullName
        profile.businessName = owner.businessName
        profile.businessEmail = owner.businessEmail || user.email
        profile.taxId = owner.gstNumber
        profile.whatsapp = owner.whatsapp
        profile.phone = profile.phone || owner.phone
        profile.isVerified = owner.isVerified
        profile.verifiedAt = owner.verifiedAt ? owner.verifiedAt.toISOString() : undefined
        profile.isManager = owner.isManager
        profile.idProofType = owner.idProofType
        profile.idProofUrl = owner.idProofUrl
        profile.businessLicenseUrl = owner.businessLicenseUrl
        profile.gstCertificateUrl = owner.gstCertificateUrl
        profile.accountHolderName = owner.accountHolderName
        profile.bankName = owner.bankName
        profile.accountNumber = owner.accountNumber
        profile.ifscCode = owner.ifscCode
        profile.bankProofUrl = owner.bankProofUrl
        profile.payoutLinked = Boolean(owner.razorpayFundAccountId)
        const maskedAccount = owner.accountNumber ? `•••• ${owner.accountNumber.slice(-4)}` : ""
        profile.payoutAccount =
          [owner.bankName, maskedAccount].filter(Boolean).join(" ") || undefined
      }

      const ownerObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId

      const [activeStations, activeStaff, revenueAgg] = await Promise.all([
        ownerId
          ? StationModel.countDocuments({
              ownerId,
              status: StationStatus.ACTIVE,
              isDeleted: { $ne: true },
            })
          : Promise.resolve(0),
        ManagerAssignmentModel.countDocuments({
          ownerId: ownerObjectId,
          status: ManagerAssignmentStatus.ACTIVE,
        }),
        ownerId
          ? SettlementModel.aggregate<{ totalGrossRevenue: number }>([
              { $match: { ownerId } },
              { $group: { _id: null, totalGrossRevenue: { $sum: "$totalAmount" } } },
            ])
          : Promise.resolve([]),
      ])

      const totalRevenue = revenueAgg[0]?.totalGrossRevenue ?? 0
      stats.activeStations = activeStations
      stats.activeStaff = activeStaff
      stats.totalRevenueProcessed = `₹${Math.round(totalRevenue).toLocaleString("en-IN")}`
    } else if (user.role === ROLE.MANAGER) {
      profile.managerBadgeId = userId ? `MGR-${userId.slice(-6).toUpperCase()}` : undefined
      const managerObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId

      const assignment = await ManagerAssignmentModel.findOne({
        managerUserId: managerObjectId,
        status: ManagerAssignmentStatus.ACTIVE,
      }).lean()

      if (assignment?.stationId) {
        const stationIdStr = String(assignment.stationId)
        profile.assignedStationId = stationIdStr
        const station = await StationModel.findById(assignment.stationId).select("name").lean()
        profile.assignedStationName = station?.name

        const now = new Date()
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
        const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

        const [totalBookings, todayQueuesHandled, inspectionsCompleted] = await Promise.all([
          BookingModel.countDocuments({ stationId: stationIdStr }),
          BookingModel.countDocuments({
            stationId: stationIdStr,
            scheduledDate: { $gte: todayStart, $lte: todayEnd },
            status: { $ne: BookingStatus.CANCELLED },
          }),
          BookingModel.countDocuments({
            stationId: stationIdStr,
            $or: [
              { preServiceInspection: { $exists: true, $ne: null } },
              { postServiceInspection: { $exists: true, $ne: null } },
            ],
          }),
        ])

        stats.totalBookings = totalBookings
        stats.todayQueuesHandled = todayQueuesHandled
        stats.inspectionsCompleted = inspectionsCompleted
      } else {
        stats.todayQueuesHandled = 0
        stats.inspectionsCompleted = 0
      }
    } else if (user.role === ROLE.ADMIN) {
      const [systemUsersCount, platformStationsCount, openTicketsCount] = await Promise.all([
        UserModel.countDocuments({}),
        StationModel.countDocuments({ status: StationStatus.ACTIVE, isDeleted: { $ne: true } }),
        IssueModel.countDocuments({ status: IssueStatus.OPEN }),
      ])

      stats.systemUsersCount = systemUsersCount
      stats.platformStationsCount = platformStationsCount
      stats.openTicketsCount = openTicketsCount
    } else {
      const [totalBookings, vehiclesAdded] = await Promise.all([
        BookingModel.countDocuments({ userId }),
        VehicleModel.countDocuments({ userId }),
      ])

      stats.totalBookings = totalBookings
      stats.favoriteStations = user.bookmarks?.length ?? 0
      stats.vehiclesAdded = vehiclesAdded
    }

    return { profile, stats }
  }
}

import { GetUsersQuery, GetUsersResponse } from "../dto/get-users.dto"
import { User } from "../../domain/entities/User"
import { UpdateUserInput } from "../dto/update-user.dto"
import { UserProfileDto } from "../dto/get-user.dto"

export interface IGetUsersUseCase {
  execute(query: GetUsersQuery): Promise<GetUsersResponse>
}

export interface IGetUserUseCase {
  execute(id: string): Promise<UserProfileDto | null>
}

export interface IUpdateUserUseCase {
  execute(id: string, updates: UpdateUserInput): Promise<User | null>
}

export interface IGetBookmarksUseCase {
  execute(userId: string): Promise<unknown[]>
}

export interface IToggleBookmarkUseCase {
  execute(userId: string, stationId: string): Promise<User | null>
}

export interface MyProfileBundleDto {
  profile: {
    id: string
    name: string
    email: string
    phone?: string
    role: string
    avatar?: string
    isVerified: boolean
    createdAt: string
    updatedAt?: string
    lastLoginAt?: string
    authProvider?: string
    walletBalance?: number
    legalFullName?: string
    businessName?: string
    businessEmail?: string
    taxId?: string
    whatsapp?: string
    verifiedAt?: string
    isManager?: boolean
    idProofType?: string
    idProofUrl?: string
    businessLicenseUrl?: string
    gstCertificateUrl?: string
    accountHolderName?: string
    bankName?: string
    accountNumber?: string
    ifscCode?: string
    bankProofUrl?: string
    payoutAccount?: string
    payoutLinked?: boolean
    assignedStationId?: string
    assignedStationName?: string
    managerBadgeId?: string
  }
  stats: {
    totalBookings: number
    favoriteStations: number
    vehiclesAdded: number
    activeStations?: number
    totalRevenueProcessed?: string
    activeStaff?: number
    todayQueuesHandled?: number
    inspectionsCompleted?: number
    systemUsersCount?: number
    platformStationsCount?: number
    openTicketsCount?: number
  }
}

export interface IGetMyProfileUseCase {
  execute(userId: string): Promise<MyProfileBundleDto>
}

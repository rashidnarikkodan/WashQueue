import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import { ITokenService } from "@/modules/auth/application/interfaces"
import { IUserRepository } from "@/modules/user/domain/repositories/user.repository"
import {
  IOwnerOnboardingDetails,
  ISubmitOnboardingUseCase,
} from "../interfaces/owner-usecases.interfaces"
import { IOwnerRepository } from "../../domain/repositories/owner.repository"
import { Owner } from "../../domain/entities/Owner"
import { ONBOARDING_STEP } from "../../domain/constants/onboarding-step.constants"
import { ROLE } from "@/shared/constants/role.constants"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import { IPayoutProvider } from "@/shared/application/interfaces/payout-provider.interface"
import { ensureOwnerPayoutAccount } from "../services/ensure-owner-payout-account.service"
import logger from "@/shared/config/logger.config"

export class SubmitOnboardingUseCase implements ISubmitOnboardingUseCase {
  constructor(
    private readonly ownerRepository: IOwnerRepository,
    private readonly tokenService: ITokenService,
    private readonly userRepository: IUserRepository,
    private readonly payoutProvider: IPayoutProvider,
    private readonly notificationDispatcher?: INotificationDispatcherService
  ) {}

  async execute(
    userId: string,
    details: IOwnerOnboardingDetails = {}
  ): Promise<{
    success: boolean
    message: string
    tokens: { accessToken: string; refreshToken: string }
  }> {
    const userDoc = await this.userRepository.findById(userId)
    if (!userDoc) {
      throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND)
    }

    const existingOwner = await this.ownerRepository.findByUserId(userId)

    const idProofUrl = details.idProofUrl ?? existingOwner?.idProofUrl
    const bankProofUrl = details.bankProofUrl ?? existingOwner?.bankProofUrl

    if (!idProofUrl) {
      throw new AppError("Identity verification document is required", HTTP_STATUS.BAD_REQUEST)
    }
    if (!bankProofUrl) {
      throw new AppError("Bank verification proof document is required", HTTP_STATUS.BAD_REQUEST)
    }

    const owner = new Owner({
      id: existingOwner?.id,
      userId,
      phone: details.phone ?? existingOwner?.phone ?? userDoc.phone,
      onboardingStep: ONBOARDING_STEP.IN_REVIEW,
      legalFullName: details.fullName ?? existingOwner?.legalFullName,
      businessName: details.businessName ?? existingOwner?.businessName,
      gstNumber: details.gstNumber ?? existingOwner?.gstNumber,
      whatsapp: details.whatsapp ?? existingOwner?.whatsapp,
      businessEmail: details.businessEmail ?? existingOwner?.businessEmail,
      isVerified: existingOwner?.isVerified ?? false,
      verifiedAt: existingOwner?.verifiedAt,
      idProofType: details.idProofType ?? existingOwner?.idProofType,
      idProofUrl,
      businessLicenseUrl: details.businessLicenseUrl ?? existingOwner?.businessLicenseUrl,
      gstCertificateUrl: details.gstCertificateUrl ?? existingOwner?.gstCertificateUrl,
      accountHolderName: details.accountHolderName ?? existingOwner?.accountHolderName,
      bankName: details.bankName ?? existingOwner?.bankName,
      accountNumber: details.accountNumber ?? existingOwner?.accountNumber,
      ifscCode: details.ifscCode ?? existingOwner?.ifscCode,
      bankProofUrl,
      razorpayContactId: existingOwner?.razorpayContactId,
      razorpayFundAccountId: existingOwner?.razorpayFundAccountId,
    })

    try {
      await ensureOwnerPayoutAccount(
        owner,
        this.payoutProvider,
        userDoc.name,
        userDoc.email,
        userDoc.phone
      )
    } catch (err: unknown) {
      logger.warn(
        { err, ownerId: owner.id },
        "Failed to create RazorpayX payout destination during onboarding submission; will retry at approval time"
      )
    }

    const savedOwner = await this.ownerRepository.save(owner)

    const targetRole = ROLE.OWNER

    const tokenPayload = {
      userId: userDoc.id || userId,
      role: targetRole,
      email: userDoc.email,
    }

    const accessToken = this.tokenService.generateAccessToken(tokenPayload)
    const refreshToken = this.tokenService.generateRefreshToken(tokenPayload)

    await this.userRepository.update(userId, { role: targetRole, refreshToken })

    if (this.notificationDispatcher) {
      try {
        // 1. Notify Owner User
        await this.notificationDispatcher.dispatch({
          recipientId: userId,
          type: "SYSTEM",
          title: "Partner Application Submitted",
          message:
            "Your onboarding application has been submitted and is currently in review by an administrator.",
          data: {
            ownerId: savedOwner.id,
            url: "/owner/onboarding",
          },
          actionType: "NAVIGATE",
        })

        // 2. Notify Platform Admins
        await this.notificationDispatcher.dispatchToAdmins({
          type: "SYSTEM",
          title: "New Partner Application",
          message: `${savedOwner.legalFullName || userDoc.name || "A partner"} submitted an onboarding application for review.`,
          data: {
            ownerId: savedOwner.id,
            applicantName: savedOwner.legalFullName || userDoc.name,
            url: "/admin/owners",
          },
          actionType: "NAVIGATE",
        })
      } catch {
        // Non-blocking
      }
    }

    return {
      success: true,
      message: "Onboarding submitted successfully. Your application is under review.",
      tokens: {
        accessToken,
        refreshToken,
      },
    }
  }
}

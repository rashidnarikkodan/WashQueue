import { AuthenticatedRequest } from "@/shared/infrastructure/http/middleware/authenticate"
import { IOwnerOnboardingDetails } from "../interfaces/owner-usecases.interfaces"
import { MediaUploadService } from "@/shared/application/services/media-upload.service"
import { MulterFileMap } from "@/shared/application/types/media-upload.types"

export interface ParsedOnboardingStepRequest {
  step: number
  details: IOwnerOnboardingDetails
}

export class OnboardingStepRequestMapper {
  constructor(private readonly mediaUploadService: MediaUploadService) {}

  async mapToOnboardingDetails(req: AuthenticatedRequest): Promise<ParsedOnboardingStepRequest> {
    const step = parseInt(req.body.step ?? "1", 10)

    const {
      fullName,
      phone,
      whatsapp,
      businessName,
      gstNumber,
      idProofType,
      accountHolderName,
      bankName,
      accountNumber,
      ifscCode,
    } = req.body

    const files = req.files as MulterFileMap | undefined

    const details: Record<string, string | undefined> = {
      fullName,
      phone,
      whatsapp,
      businessName,
      gstNumber,
      idProofType,
      accountHolderName,
      bankName,
      accountNumber,
      ifscCode,
    }

    const [idProofUrl, businessLicenseUrl, gstCertificateUrl, bankProofUrl] = await Promise.all([
      this.mediaUploadService.uploadFileByFieldname(files, "idProofFile", "washqueue/onboarding"),
      this.mediaUploadService.uploadFileByFieldname(
        files,
        "businessLicenseFile",
        "washqueue/onboarding"
      ),
      this.mediaUploadService.uploadFileByFieldname(
        files,
        "gstCertificateFile",
        "washqueue/onboarding"
      ),
      this.mediaUploadService.uploadFileByFieldname(files, "bankProofFile", "washqueue/onboarding"),
    ])

    if (idProofUrl) details.idProofUrl = idProofUrl
    if (businessLicenseUrl) details.businessLicenseUrl = businessLicenseUrl
    if (gstCertificateUrl) details.gstCertificateUrl = gstCertificateUrl
    if (bankProofUrl) details.bankProofUrl = bankProofUrl

    const cleanDetails = Object.fromEntries(
      Object.entries(details).filter(([, v]) => v !== undefined && v !== "")
    ) as IOwnerOnboardingDetails

    return {
      step,
      details: cleanDetails,
    }
  }
}

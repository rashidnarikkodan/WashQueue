import { FileText, ChevronRight, ShieldCheck } from "lucide-react"

interface OnboardingDetailsSummaryProps {
  details: {
    fullName?: string
    phone?: string
    whatsapp?: string
    businessName?: string
    gstNumber?: string
    idProofType?: string
    idProofUrl?: string
    accountHolderName?: string
    bankName?: string
    accountNumber?: string
    ifscCode?: string
    bankProofUrl?: string
    businessLicenseUrl?: string
    gstCertificateUrl?: string
  }
  email?: string
  idProofFile?: File | null
  bankProofFile?: File | null
  businessLicenseFile?: File | null
  gstCertificateFile?: File | null
  onEditStep?: (step: number) => void
  flat?: boolean
}

const getApiUrl = (path?: string) => {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const base = import.meta.env.VITE_API_URL || "http://localhost:3000"
  return `${base}${path}`
}

const OnboardingDetailsSummary = ({
  details = {},
  email,
  idProofFile = null,
  bankProofFile = null,
  businessLicenseFile = null,
  gstCertificateFile = null,
  onEditStep,
  flat = false,
}: OnboardingDetailsSummaryProps) => {
  const sectionClass = flat
    ? "space-y-4 pt-4 border-t border-border/60 first:pt-0 first:border-t-0"
    : "border border-border rounded-2xl bg-muted/20 p-5 space-y-4"
  const renderDocumentPreview = (label: string, file: File | null, url?: string) => {
    const previewUrl = file ? URL.createObjectURL(file) : url ? getApiUrl(url) : null
    const fileName = file ? file.name : url ? "Attached Document" : null

    if (!previewUrl) {
      return (
        <div className="p-3.5 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-xs font-bold text-center">
          Missing Document
        </div>
      )
    }

    return (
      <a
        href={previewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between p-3 border border-border hover:border-primary/40 bg-muted/30 hover:bg-muted/60 rounded-xl transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-card border border-border text-muted-foreground flex items-center justify-center shrink-0">
            <FileText size={16} />
          </div>
          <div className="text-left min-w-0">
            <span className="text-xs font-bold text-foreground block truncate">{label}</span>
            <span className="text-[10px] text-muted-foreground font-semibold truncate block max-w-[180px]">
              {fileName}
            </span>
          </div>
        </div>
        <ChevronRight size={14} className="text-muted-foreground" />
      </a>
    )
  }

  return (
    <div className="space-y-6 pt-2 text-left">
      <div className={sectionClass}>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <ShieldCheck size={16} />
            </div>
            <h4 className="text-sm font-black text-foreground uppercase tracking-wider">
              Identity &amp; Business Details
            </h4>
          </div>
          {onEditStep && (
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs border-b border-border/60 pb-5">
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Legal Full Name
            </span>
            <span className="text-foreground font-bold">{details.fullName || "Not Provided"}</span>
          </div>
          {email && (
            <div>
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
                Email Address
              </span>
              <span className="text-foreground font-bold truncate block max-w-[180px]">
                {email}
              </span>
            </div>
          )}
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Phone Number
            </span>
            <span className="text-foreground font-bold">
              {details.phone ? `+91 ${details.phone}` : "Not Provided"}
            </span>
          </div>
          {details.whatsapp && (
            <div>
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
                WhatsApp Number
              </span>
              <span className="text-foreground font-bold">{details.whatsapp}</span>
            </div>
          )}
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Business Name
            </span>
            <span className="text-foreground font-bold">
              {details.businessName || "Not Provided"}
            </span>
          </div>
          {details.gstNumber && (
            <div>
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
                GST Number
              </span>
              <span className="text-foreground font-bold uppercase">{details.gstNumber}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1 text-xs">
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2">
              ID Proof Type
            </span>
            <div className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
              <FileText size={18} className="text-primary" />
              <div>
                <p className="font-bold text-foreground capitalize">
                  {details.idProofType || "None"} Card
                </p>
                <p className="text-[10px] text-muted-foreground">Legal ID Verification</p>
              </div>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2">
              Uploaded Document
            </span>
            {renderDocumentPreview("ID Proof", idProofFile, details.idProofUrl)}
          </div>
        </div>
      </div>

      <div className={sectionClass}>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center border border-success/20 text-success">
              <ShieldCheck size={16} />
            </div>
            <h4 className="text-sm font-black text-foreground uppercase tracking-wider">
              Payout Details
            </h4>
          </div>
          {onEditStep && (
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs border-b border-border/60 pb-5">
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Account Holder Name
            </span>
            <span className="text-foreground font-bold">
              {details.accountHolderName || "Not Provided"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Bank Name
            </span>
            <span className="text-foreground font-bold">{details.bankName || "Not Provided"}</span>
          </div>
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              Account Number
            </span>
            <span className="text-foreground font-bold font-mono">
              {details.accountNumber || "Not Provided"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1">
              IFSC Code
            </span>
            <span className="text-foreground font-bold uppercase font-mono">
              {details.ifscCode || "Not Provided"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1 text-xs">
          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2">
              Verification Method
            </span>
            <div className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
              <FileText size={18} className="text-primary" />
              <div>
                <p className="font-bold text-foreground">Bank Verification File</p>
                <p className="text-[10px] text-muted-foreground">Cancelled Cheque / Passbook</p>
              </div>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2">
              Uploaded Proof
            </span>
            {renderDocumentPreview("Bank Proof", bankProofFile, details.bankProofUrl)}
          </div>
        </div>
      </div>

      {(details.businessLicenseUrl ||
        details.gstCertificateUrl ||
        businessLicenseFile ||
        gstCertificateFile) && (
        <div className={sectionClass}>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center border border-warning/20 text-warning">
                <FileText size={16} />
              </div>
              <h4 className="text-sm font-black text-foreground uppercase tracking-wider">
                Business Licenses &amp; Verification
              </h4>
            </div>
            {onEditStep && (
              <button
                type="button"
                onClick={() => onEditStep(1)}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(details.businessLicenseUrl || businessLicenseFile) && (
              <div>
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2 text-left">
                  Business License
                </span>
                {renderDocumentPreview(
                  "Business License",
                  businessLicenseFile,
                  details.businessLicenseUrl
                )}
              </div>
            )}

            {(details.gstCertificateUrl || gstCertificateFile) && (
              <div>
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-2 text-left">
                  GST Certificate
                </span>
                {renderDocumentPreview(
                  "GST Certificate",
                  gstCertificateFile,
                  details.gstCertificateUrl
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default OnboardingDetailsSummary

import {
  Briefcase,
  CheckCircle2,
  Landmark,
  MessageSquare,
  FileText,
  ExternalLink,
  ShieldCheck,
  CalendarCheck,
  Pencil,
} from "lucide-react"

interface BusinessDetailsCardProps {
  isVerified: boolean
  legalFullName?: string
  businessName?: string
  taxId?: string
  businessEmail?: string
  email: string
  whatsapp?: string
  phone?: string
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
  payoutLinked?: boolean
  onEditClick?: () => void
}

export default function BusinessDetailsCard({
  isVerified,
  legalFullName,
  businessName,
  taxId,
  businessEmail,
  email,
  whatsapp,
  phone,
  verifiedAt,
  isManager,
  idProofType,
  idProofUrl,
  businessLicenseUrl,
  gstCertificateUrl,
  accountHolderName,
  bankName,
  accountNumber,
  ifscCode,
  bankProofUrl,
  payoutLinked,
  onEditClick,
}: BusinessDetailsCardProps) {
  const maskedAccount = accountNumber ? `•••• ${accountNumber.slice(-4)}` : null
  const formattedVerifiedAt = verifiedAt
    ? new Date(verifiedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : null

  const documents = [
    { label: "ID Proof", url: idProofUrl },
    { label: "Bank Proof", url: bankProofUrl },
    { label: "Business License", url: businessLicenseUrl },
    { label: "GST Certificate", url: gstCertificateUrl },
  ].filter((doc): doc is { label: string; url: string } => Boolean(doc.url))

  return (
    <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 space-y-4 sm:space-y-5 shadow-xs sm:shadow-xl text-card-foreground">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-foreground">
            Business, KYC &amp; Payout Information
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isManager && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border bg-primary/10 text-primary border-primary/20">
              Station Manager Access
            </span>
          )}
          <span
            className={`flex items-center gap-1.5 px-3 py-1 sm:px-4 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider border w-fit ${
              isVerified
                ? "bg-success/10 text-success border-success/20"
                : "bg-warning/10 text-warning border-warning/20"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isVerified ? "Verified Partner" : "Pending Verification"}
          </span>

          {onEditClick && (
            <button
              type="button"
              onClick={onEditClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-xs font-bold text-foreground transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-primary" />
              <span>Edit Details</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-primary/5 border border-primary/20 p-3.5 sm:p-4 lg:p-5 rounded-lg sm:rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-primary block">
            REGISTERED BUSINESS BRAND
          </span>
          <p className="text-lg sm:text-xl lg:text-2xl font-black text-foreground tracking-tight">
            {businessName || "Not provided"}
          </p>
        </div>

        {formattedVerifiedAt && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <CalendarCheck className="w-4 h-4 text-success" />
            <span>Verified on {formattedVerifiedAt}</span>
          </div>
        )}
      </div>

      {/* Identity & Contact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
            LEGAL FULL NAME
          </span>
          <p className="text-sm sm:text-base font-semibold text-foreground">
            {legalFullName || "Not provided"}
          </p>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
            BUSINESS EMAIL
          </span>
          <p className="text-sm sm:text-base font-semibold text-foreground truncate">
            {businessEmail || email || "N/A"}
          </p>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
            WHATSAPP SUPPORT
          </span>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-success" />
            <p className="text-sm sm:text-base font-semibold text-foreground">
              {whatsapp || phone || "N/A"}
            </p>
          </div>
        </div>

        {taxId && (
          <div className="space-y-0.5 sm:space-y-1">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              GST / TAX ID
            </span>
            <p className="text-sm sm:text-base font-semibold text-foreground uppercase">{taxId}</p>
          </div>
        )}
      </div>

      {/* Settlement Payout Account */}
      <div className="pt-3 border-t border-border/60 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              Settlement Payout Account
            </span>
          </div>
          {payoutLinked && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-success/10 text-success border border-success/20">
              <ShieldCheck className="w-3 h-3" />
              Payout Gateway Linked
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 bg-muted/30 border border-border/70 rounded-xl p-3.5 sm:p-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              BANK NAME
            </span>
            <p className="text-xs sm:text-sm font-semibold text-foreground">
              {bankName || "Not configured"}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              ACCOUNT HOLDER
            </span>
            <p className="text-xs sm:text-sm font-semibold text-foreground">
              {accountHolderName || "Not configured"}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              ACCOUNT NUMBER
            </span>
            <p className="text-xs sm:text-sm font-semibold text-foreground font-mono">
              {maskedAccount || "Not configured"}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              IFSC CODE
            </span>
            <p className="text-xs sm:text-sm font-semibold text-foreground font-mono uppercase">
              {ifscCode || "Not configured"}
            </p>
          </div>
        </div>
      </div>

      {/* KYC & Documents */}
      {(idProofType || documents.length > 0) && (
        <div className="pt-3 border-t border-border/60 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              KYC &amp; Verification Documents
            </span>
            {idProofType && (
              <span className="text-[11px] font-semibold text-muted-foreground capitalize">
                ID Type: <span className="text-foreground font-bold">{idProofType}</span>
              </span>
            )}
          </div>

          {documents.length > 0 && (
            <div className="flex flex-wrap gap-2.5">
              {documents.map((doc) => (
                <a
                  key={doc.label}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-muted/30 hover:bg-muted/60 text-xs font-semibold text-foreground transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-primary" />
                  <span>{doc.label}</span>
                  <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

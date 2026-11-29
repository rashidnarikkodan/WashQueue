import { Shield, ShieldCheck, Cpu, KeyRound } from "lucide-react"

interface AdminGovernanceCardProps {
  adminTier?: string
  securityClearance?: string
  department?: string
}

export default function AdminGovernanceCard({
  adminTier,
  securityClearance,
  department,
}: AdminGovernanceCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-4 shadow-xs sm:shadow-xl text-card-foreground">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-foreground">
            Admin Access & Security Governance
          </h2>
        </div>

        <span className="flex items-center gap-1.5 px-3 py-1 sm:px-4 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 w-fit">
          <ShieldCheck className="w-3.5 h-3.5" />
          {adminTier || "Super Administrator"}
        </span>
      </div>

      <div className="bg-primary/5 border border-primary/20 p-3.5 sm:p-4 lg:p-5 rounded-lg sm:rounded-xl space-y-0.5 sm:space-y-1">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-primary block">
          SECURITY CLEARANCE & SCOPE
        </span>
        <p className="text-base sm:text-lg lg:text-xl font-black text-foreground tracking-tight">
          {securityClearance || "Level 5 - Unrestricted System Operations"}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
            GOVERNANCE DEPARTMENT
          </span>
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" />
            <p className="text-sm sm:text-base font-semibold text-foreground">
              {department || "Platform Infrastructure & Security"}
            </p>
          </div>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
            SYSTEM PERMISSIONS
          </span>
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-success" />
            <p className="text-sm sm:text-base font-semibold text-foreground">
              Full Administrative Rights
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

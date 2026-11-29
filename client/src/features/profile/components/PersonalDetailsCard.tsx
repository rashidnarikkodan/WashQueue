import { User as UserIcon, CheckCircle2, Phone } from "lucide-react"

interface PersonalDetailsCardProps {
  name: string
  email: string
  phone?: string
  isVerified?: boolean
  walletBalance?: number
}

export default function PersonalDetailsCard({
  name,
  email,
  phone,
  isVerified,
  walletBalance,
}: PersonalDetailsCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-4 shadow-xs sm:shadow-xl h-full flex flex-col justify-between text-card-foreground">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <UserIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-foreground">
            Personal Details
          </h2>
        </div>

        {isVerified && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-success/10 text-success border border-success/20">
            <CheckCircle2 className="w-3 h-3" />
            Verified
          </span>
        )}
      </div>

      <div className="space-y-3.5 sm:space-y-5 flex-grow flex flex-col justify-around">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
          <div className="space-y-0.5 sm:space-y-1">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              FULL NAME
            </span>
            <p className="text-sm sm:text-lg font-semibold text-foreground">{name || "N/A"}</p>
          </div>

          <div className="space-y-0.5 sm:space-y-1 overflow-hidden">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              EMAIL
            </span>
            <p className="text-sm sm:text-lg font-semibold text-foreground truncate">
              {email || "N/A"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6 pt-2 border-t border-border/60">
          <div className="space-y-0.5 sm:space-y-1">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              PRIMARY PHONE
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
              <p className="text-sm sm:text-lg font-semibold text-foreground">{phone || "N/A"}</p>
            </div>
          </div>

          <div className="space-y-0.5 sm:space-y-1">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              WALLET BALANCE
            </span>
            <p className="text-sm sm:text-lg font-semibold text-foreground">
              ₹{(walletBalance ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

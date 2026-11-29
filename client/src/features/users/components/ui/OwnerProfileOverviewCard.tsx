import { useMemo } from "react"
import { Building, Shield } from "lucide-react"
import OnboardingDetailsSummary from "./OnboardingDetailsSummary"
import { DataTable, type Column } from "@/shared/components/data-table"
import type { User, OwnerStation } from "../../types"

interface OwnerProfileOverviewCardProps {
  user: User
  stations: OwnerStation[]
}

export default function OwnerProfileOverviewCard({
  user,
  stations,
}: OwnerProfileOverviewCardProps) {
  const columns: Column<OwnerStation>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Station Name",
        accessor: "name",
        cell: (s) => <span className="font-extrabold text-foreground">{s.name}</span>,
      },
      {
        id: "location",
        header: "Location",
        accessor: "location",
        cell: (s) => <span className="text-muted-foreground">{s.location}</span>,
      },
      {
        id: "status",
        header: "Status",
        accessor: "status",
        cell: (s) => (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded font-bold border text-[9px] uppercase ${
              s.status === "ONLINE"
                ? "bg-success/10 text-success border-success/20"
                : s.status === "MAINTENANCE"
                  ? "bg-warning/10 text-warning border-warning/20"
                  : "bg-muted text-muted-foreground border-border"
            }`}
          >
            {s.status}
          </span>
        ),
      },
      {
        id: "sessions",
        header: "Total Sessions",
        accessor: "sessions",
        cell: (s) => (
          <span className="font-black text-foreground">{s.sessions.toLocaleString()}</span>
        ),
      },
    ],
    []
  )

  return (
    <div className="border border-border bg-card rounded-3xl p-5 xl:p-6 shadow-xl space-y-6 text-left">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Building size={16} className="text-primary" />
          <h2 className="text-base font-black uppercase text-foreground tracking-widest font-sans">
            Owner Profile Overview
          </h2>
        </div>
        <p className="text-muted-foreground text-xs font-medium">
          Enterprise Partner Account Overview
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-primary" />
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
              Submitted KYC &amp; Verification Details
            </h3>
          </div>

          <OnboardingDetailsSummary
            details={user.onboardingDetails || {}}
            email={user.email}
            flat
          />
        </div>

        <div className="space-y-3.5 pt-4 border-t border-border/60">
          <h4 className="text-[10px] text-muted-foreground font-black tracking-widest uppercase">
            Registered Service Stations ({stations.length})
          </h4>

          <DataTable<OwnerStation>
            columns={columns}
            data={stations}
            rowKey={(s) => s._id ?? s.name}
            emptyMessage="No stations registered under this account."
          />
        </div>
      </div>
    </div>
  )
}

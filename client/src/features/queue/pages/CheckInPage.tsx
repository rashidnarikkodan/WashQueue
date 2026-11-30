import { useState } from "react"
import { useLocation, useSearchParams } from "react-router-dom"
import CheckInComponent from "../components/layouts/CheckInComponent"
import WalkInComponent from "../components/layouts/WalkInComponent"
import ScrollableTabs, { type TabItem } from "@/shared/components/ui/ScrollableTabs"

interface CheckInPageProps {
  defaultTab?: "CHECK_IN" | "WALK_IN"
}

interface CheckInPageLocationState {
  tab?: "CHECK_IN" | "WALK_IN"
  bookingNumber?: string
}

export default function CheckInPage({ defaultTab = "CHECK_IN" }: CheckInPageProps) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const locationState = location.state as CheckInPageLocationState | null | undefined

  const queryTab = searchParams.get("tab")?.toUpperCase()
  const resolvedTab: "CHECK_IN" | "WALK_IN" =
    queryTab === "WALK_IN" || queryTab === "CHECK_IN"
      ? queryTab
      : locationState?.bookingNumber ||
          searchParams.get("bookingNumber") ||
          searchParams.get("bookingId")
        ? "CHECK_IN"
        : locationState?.tab || defaultTab

  const [userSelectedTab, setUserSelectedTab] = useState<"CHECK_IN" | "WALK_IN" | null>(null)
  const activeTab = userSelectedTab ?? resolvedTab

  const tabs: TabItem[] = [
    { id: "CHECK_IN", label: "Check-In" },
    { id: "WALK_IN", label: "Walk-In Booking" },
  ]

  return (
    <div className="w-full max-w-[1600px] mx-auto px-1 sm:px-4 md:px-6 pt-2 pb-12 sm:pb-16 space-y-5 sm:space-y-6 min-w-0">
      <div className="space-y-1.5 sm:space-y-2 border-b border-border pb-4 sm:pb-6">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight">
          Customer Arrival Desk
        </h1>
        <p className="text-xs sm:text-base text-muted-foreground font-medium">
          Manage customer arrivals, booking check-ins, and walk-in bookings.
        </p>
      </div>

      <ScrollableTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(tabId) => setUserSelectedTab(tabId as "CHECK_IN" | "WALK_IN")}
      />

      {activeTab === "CHECK_IN" ? <CheckInComponent /> : <WalkInComponent />}
    </div>
  )
}

import MobileBottomNav from "../../shared/components/layouts/MobileBottomNav"
import { customerBottomNavItems, guestBottomNavItems } from "../../shared/config/sidebar.config"

export default function MobileBottomNavWrapper({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <MobileBottomNav
      items={isAuthenticated ? customerBottomNavItems : guestBottomNavItems}
      showMenuSheet={false}
    />
  )
}

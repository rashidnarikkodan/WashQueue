import { useEffect } from "react"
import { useNavigate, Navigate } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { useProfileStore } from "../store/profile.store"
import { useAuthStore } from "@/features/auth/store/auth.store"
import ProfileHeader from "../components/ProfileHeader"
import ProfileActivityStats from "../components/ProfileActivityStats"
import PersonalDetailsCard from "../components/PersonalDetailsCard"
import BusinessDetailsCard from "../components/BusinessDetailsCard"
import ManagerStationDetailsCard from "../components/ManagerStationDetailsCard"
import AdminGovernanceCard from "../components/AdminGovernanceCard"
import AccountDetailsCard from "../components/AccountDetailsCard"
import ProfileFooterActions from "../components/ProfileFooterActions"
import EditProfileModal from "../components/EditProfileModal"
import ChangePasswordModal from "../components/ChangePasswordModal"

export default function ProfilePage() {
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuthStore(
    useShallow((s) => ({
      isAuthenticated: s.isAuthenticated,
      user: s.user,
      logout: s.logout,
    }))
  )

  const {
    profile,
    stats,
    isLoading,
    isUpdating,
    isEditModalOpen,
    isChangePasswordModalOpen,
    setEditModalOpen,
    setChangePasswordModalOpen,
    loadProfile,
    updateProfile,
  } = useProfileStore(
    useShallow((s) => ({
      profile: s.profile,
      stats: s.stats,
      isLoading: s.isLoading,
      isUpdating: s.isUpdating,
      isEditModalOpen: s.isEditModalOpen,
      isChangePasswordModalOpen: s.isChangePasswordModalOpen,
      setEditModalOpen: s.setEditModalOpen,
      setChangePasswordModalOpen: s.setChangePasswordModalOpen,
      loadProfile: s.loadProfile,
      updateProfile: s.updateProfile,
    }))
  )

  useEffect(() => {
    if (isAuthenticated) {
      loadProfile()
    }
  }, [isAuthenticated, loadProfile])

  const handleSignOut = () => {
    logout()
    navigate("/login")
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  if (isLoading || !profile) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-center items-center gap-4 pt-24 pb-16">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground font-medium">Loading profile information...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pt-3 sm:pt-6 pb-12 sm:pb-16 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4 sm:space-y-8">
        <ProfileHeader
          name={profile.name}
          avatar={profile.avatar}
          role={profile.role}
          isVerified={profile.isVerified}
          email={profile.email}
          phone={profile.phone}
          createdAt={profile.createdAt}
          department={profile.department}
          businessName={profile.businessName}
          assignedStationName={profile.assignedStationName}
          onEditClick={() => setEditModalOpen(true)}
        />

        <ProfileActivityStats
          role={profile.role}
          totalBookings={stats.totalBookings}
          favoriteStations={stats.favoriteStations}
          vehiclesAdded={stats.vehiclesAdded}
          activeStations={stats.activeStations}
          totalRevenueProcessed={stats.totalRevenueProcessed}
          activeStaff={stats.activeStaff}
          todayQueuesHandled={stats.todayQueuesHandled}
          inspectionsCompleted={stats.inspectionsCompleted}
          systemUsersCount={stats.systemUsersCount}
          platformStationsCount={stats.platformStationsCount}
          openTicketsCount={stats.openTicketsCount}
        />

        {/* Role Specific Section */}
        {profile.role === "owner" && (
          <div className="w-full">
            <BusinessDetailsCard
              isVerified={profile.isVerified}
              businessName={profile.businessName}
              taxId={profile.taxId}
              businessEmail={profile.businessEmail}
              email={profile.email}
              whatsapp={profile.whatsapp}
              phone={profile.phone}
              headquarters={profile.headquarters}
              payoutAccount={profile.payoutAccount}
            />
          </div>
        )}

        {profile.role === "manager" && (
          <div className="w-full">
            <ManagerStationDetailsCard
              managerBadgeId={profile.managerBadgeId}
              assignedStationName={profile.assignedStationName}
              shiftSchedule={profile.shiftSchedule}
              emergencyContact={profile.emergencyContact}
            />
          </div>
        )}

        {profile.role === "admin" && (
          <div className="w-full">
            <AdminGovernanceCard
              adminTier={profile.adminTier}
              securityClearance={profile.securityClearance}
              department={profile.department}
            />
          </div>
        )}

        {/* Common Details Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 items-stretch">
          <PersonalDetailsCard
            name={profile.name}
            email={profile.email}
            phone={profile.phone}
            emergencyContact={profile.emergencyContact}
            bio={profile.bio}
          />
          <AccountDetailsCard authProvider={profile.authProvider} createdAt={profile.createdAt} />
        </div>

        <ProfileFooterActions
          onChangePasswordClick={() => setChangePasswordModalOpen(true)}
          onSignOutClick={handleSignOut}
          isLocal={profile.authProvider === "local"}
          role={profile.role}
        />
      </div>

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialValues={{
          role: profile.role,
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          avatar: profile.avatar,
          bio: profile.bio,
          emergencyContact: profile.emergencyContact,
          businessName: profile.businessName,
          businessEmail: profile.businessEmail,
          taxId: profile.taxId,
          whatsapp: profile.whatsapp,
          headquarters: profile.headquarters,
          assignedStationName: profile.assignedStationName,
          shiftSchedule: profile.shiftSchedule,
          managerBadgeId: profile.managerBadgeId,
          adminTier: profile.adminTier,
          department: profile.department,
        }}
        onSubmit={updateProfile}
        isSubmitting={isUpdating}
      />

      <ChangePasswordModal
        isOpen={isChangePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
      />
    </div>
  )
}

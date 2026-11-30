import { useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FileText } from "lucide-react"
import type { BookingResponse } from "@/shared/apis/booking.api"
import QRCodePass from "@/shared/components/ui/QRCodePass"

import BookingStatusTracker from "./BookingStatusTracker"
import ServiceDurationTimerCard from "./ServiceDurationTimerCard"
import BookingPaymentSummaryCard from "./BookingPaymentSummaryCard"
import BookingSpecificationsCard from "./BookingSpecificationsCard"
import BookingActivityHistoryCard from "./BookingActivityHistoryCard"
import InspectionReportCard from "./InspectionReportCard"
import {
  CustomerActionHeaderButtons,
  CustomerSupportSidebarWidget,
} from "./actions/CustomerBookingActions"
import { StaffHeaderActions, StaffSidebarWorkflowPanel } from "./actions/StaffBookingActions"
import {
  getServiceDisplayName,
  getStationDisplayName,
  getVehicleDisplayName,
  getVehiclePlateNumber,
} from "../../utils/booking-display.utils"
import type { RoleType } from "@/shared/constants/role.const"
import { BOOKING_STATUS } from "@/shared/constants/booking.constants"

export interface UnifiedBookingDetailsViewProps {
  booking: BookingResponse
  formattedDates: { dateStr: string; timeStr: string }
  currentStageIndex: number
  stages?: Array<{ id: string; label: string }>
  onOpenCancelModal: () => void
  onOpenRescheduleModal?: () => void
  onAdvanceStatus?: (targetStatus: string) => Promise<void>
  isAdvancingStatus?: boolean
  basePath?: string
  userRole?: RoleType | "CUSTOMER" | "MANAGER" | "OWNER" | "ADMIN"
}

export default function UnifiedBookingDetailsView({
  booking,
  formattedDates,
  currentStageIndex,
  stages,
  onOpenCancelModal,
  onOpenRescheduleModal,
  onAdvanceStatus,
  isAdvancingStatus = false,
  basePath,
  userRole = "customer",
}: UnifiedBookingDetailsViewProps) {
  const navigate = useNavigate()
  const normalizedRole = userRole.toLowerCase()
  const isCustomer = normalizedRole === "customer"
  const navBasePath = basePath || (isCustomer ? "" : "/manager/bookings")

  const vehicleName = getVehicleDisplayName(booking)
  const plateNumber = getVehiclePlateNumber(booking)
  const serviceName = getServiceDisplayName(booking)
  const stationName = getStationDisplayName(booking)
  const stationLocation = booking.stationDetails?.city || ""

  const totalPrice = booking.pricingSnapshot?.totalPrice ?? 0
  const paymentMethodStr = booking.paymentMethod
    ? booking.paymentMethod.replace("_", " ")
    : "ONLINE"
  const paymentStatusStr = booking.paymentStatus || "PENDING"
  const bookingStatusStr = booking.status ? booking.status.replace("_", " ") : "PENDING"

  const qrPayload = useMemo(
    () =>
      booking.rawQrToken ||
      JSON.stringify({
        bookingNumber: booking.bookingNumber,
        id: booking.id,
        stationId: booking.stationId,
        vehicleId: booking.vehicleId,
        status: booking.status,
      }),
    [booking]
  )

  const inspectionLog = useMemo(() => {
    if (!booking.statusHistory) return null
    return booking.statusHistory.find(
      (l) => l.notes && (l.toStatus === "IN_SERVICE" || l.toStatus === "CHECKED_IN")
    )
  }, [booking.statusHistory])

  return (
    <div className="space-y-8 text-left animate-in fade-in duration-300">
      {/* Top Header */}
      {isCustomer ? (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              {vehicleName}
            </h1>
            <span className="font-mono text-xs px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold">
              #{booking.bookingNumber}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage your booking schedules, track live bay queue progress, and access check-in QR
            passes.
          </p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Booking Details Overview
            </h1>
            <p className="text-xs text-muted-foreground">
              Station bay queue monitoring, customer verification, and live service workflow
              controls
            </p>
          </div>

          <StaffHeaderActions
            booking={booking}
            onOpenCancelModal={onOpenCancelModal}
            onAdvanceStatus={onAdvanceStatus}
            isAdvancingStatus={isAdvancingStatus}
          />
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Card */}
          <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card shadow-xl space-y-8 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                      booking.status === "COMPLETED"
                        ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                        : booking.status === "IN_SERVICE" || booking.status === "CHECKED_IN"
                          ? "bg-blue-500/15 text-blue-500 border border-blue-500/30 animate-pulse"
                          : booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                            ? "bg-destructive/15 text-destructive border border-destructive/30"
                            : "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current" />
                    <span>{bookingStatusStr}</span>
                  </span>
                  {booking.isWalkIn && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border bg-amber-500/10 text-amber-500 border-amber-500/25">
                      Walk-in
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground font-mono">
                    {formattedDates.dateStr}
                  </span>
                </div>

                <Link to={`/stations/${booking.stationId}`}>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight hover:text-primary">
                    {stationName}
                  </h2>
                </Link>
                <p className="text-xs text-primary font-medium flex items-center gap-1.5">
                  <span className="text font-bold text-lg"> #{booking.bookingNumber} </span>
                </p>
              </div>

              <div className="text-left sm:text-right space-y-1 bg-muted/40 p-4 rounded-2xl border border-border sm:border-0 sm:p-0 sm:bg-transparent">
                <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest block">
                  Total Amount
                </span>
                <span className="text-2xl sm:text-3xl font-black text-foreground font-sans">
                  ₹{totalPrice.toLocaleString("en-IN")}
                </span>
                <div className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">
                  ✓ {paymentStatusStr} via {paymentMethodStr}
                </div>
              </div>
            </div>

            {/* Status Stepper */}
            <BookingStatusTracker
              booking={booking}
              currentStageIndex={currentStageIndex}
              title="Live Service Progress"
              stages={stages}
            />

            {/* Single Cancellation Details Section */}
            {booking.status === "CANCELLED" && (
              <div className="p-4 rounded-2xl border border-destructive/20 bg-destructive/5 space-y-1.5 text-left">
                <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                  <span className="font-semibold text-muted-foreground">Cancellation Reason: </span>
                  {booking.cancellation?.cancellationReason || "No reason provided."}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  {booking.cancellation?.cancelledAt && (
                    <span className="font-mono">
                      Cancelled on {new Date(booking.cancellation.cancelledAt).toLocaleString()}
                    </span>
                  )}
                  {booking.cancellation?.cancelledBy && (
                    <span>
                      By:{" "}
                      <strong className="text-foreground font-semibold">
                        {booking.cancellation.cancelledBy === booking.userId
                          ? "Customer"
                          : "Station Staff"}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Customer Actions */}
            {isCustomer && (
              <CustomerActionHeaderButtons
                booking={booking}
                formattedDates={formattedDates}
                onOpenCancelModal={onOpenCancelModal}
                onOpenRescheduleModal={onOpenRescheduleModal}
              />
            )}
          </div>

          <BookingSpecificationsCard booking={booking} formattedDates={formattedDates} />

          {isCustomer && <ServiceDurationTimerCard booking={booking} mode="countdown" />}

          {/* Pre-Service Inspection Card */}
          {(booking.preServiceInspection || inspectionLog?.notes || !isCustomer) && (
            <InspectionReportCard
              title="Pre-Service Inspection"
              type="PRE"
              inspection={
                booking.preServiceInspection
                  ? {
                      inspectorName: "Station Inspector",
                      inspectedAt: booking.preServiceInspection.capturedAt,
                      notes: booking.preServiceInspection.notes,
                      photos: booking.preServiceInspection.photos,
                    }
                  : inspectionLog?.notes
                    ? { notes: inspectionLog.notes }
                    : null
              }
              statusBadgeText={
                booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                  ? "NOT APPLICABLE"
                  : booking.status === "IN_SERVICE" ||
                      booking.status === "SERVICE_COMPLETED" ||
                      booking.status === "COMPLETED"
                    ? "CONDUCTED"
                    : "PENDING"
              }
              statusBadgeClass={
                booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                  ? "bg-muted text-muted-foreground border border-border"
                  : booking.status === "IN_SERVICE" ||
                      booking.status === "SERVICE_COMPLETED" ||
                      booking.status === "COMPLETED"
                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
              }
              actionButton={
                !isCustomer &&
                !booking.preServiceInspection &&
                booking.status !== "CANCELLED" &&
                booking.status !== "NO_SHOW" ? (
                  <button
                    type="button"
                    onClick={() => navigate(`${navBasePath}/${booking.id}/pre-inspection`)}
                    className="px-3 py-1.5 rounded-xl bg-card border border-border text-foreground hover:bg-muted text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <FileText size={14} />
                    <span>Log Pre-Inspection</span>
                  </button>
                ) : undefined
              }
            />
          )}

          {/* Post-Service Inspection Card */}
          {(booking.postServiceInspection || !isCustomer) && (
            <InspectionReportCard
              title="Post-Service Quality Inspection"
              type="POST"
              inspection={
                booking.postServiceInspection
                  ? {
                      inspectorName: "Quality Inspector",
                      inspectedAt: booking.postServiceInspection.capturedAt,
                      notes: booking.postServiceInspection.notes,
                      photos: booking.postServiceInspection.photos,
                      checklist: booking.postServiceInspection.checklist?.map((c) => ({
                        itemId: c.key,
                        label: c.label,
                        passed: c.passed,
                        notes: c.remark,
                      })),
                    }
                  : null
              }
              statusBadgeText={
                booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                  ? "NOT APPLICABLE"
                  : booking.status === "COMPLETED"
                    ? "COMPLETED"
                    : booking.status === "SERVICE_COMPLETED"
                      ? "READY FOR HANDOVER"
                      : "LOCKED"
              }
              statusBadgeClass={
                booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                  ? "bg-muted text-muted-foreground border border-border"
                  : booking.status === "COMPLETED" || booking.status === "SERVICE_COMPLETED"
                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    : "bg-muted text-muted-foreground border border-border"
              }
              actionButton={
                !isCustomer &&
                !booking.postServiceInspection &&
                (booking.status === "SERVICE_COMPLETED" ||
                  booking.status === "AWAITING_HANDOVER" ||
                  booking.status === "IN_SERVICE") ? (
                  <button
                    type="button"
                    onClick={() => navigate(`${navBasePath}/${booking.id}/post-inspection`)}
                    className="px-3 py-1.5 rounded-xl bg-card border border-border text-foreground text-xs font-bold hover:bg-muted cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <FileText size={14} />
                    <span>Log Post-Inspection</span>
                  </button>
                ) : undefined
              }
            />
          )}

          <BookingActivityHistoryCard booking={booking} />
        </div>

        {/* Right Column (Sidebar) */}
        <div className="lg:col-span-4 space-y-6">
          {isCustomer ? (
            <>
              <QRCodePass
                value={qrPayload}
                bookingNumber={booking.bookingNumber}
                stationName={stationName}
                stationCity={stationLocation}
                vehicleName={vehicleName}
                plateNumber={plateNumber}
                serviceName={serviceName}
                scheduledDate={formattedDates.dateStr}
                scheduledTime={formattedDates.timeStr}
                totalPrice={totalPrice}
                paymentStatus={paymentStatusStr}
              />
              <BookingPaymentSummaryCard booking={booking} variant="sidebar" />
              {booking.status == BOOKING_STATUS.COMPLETED && (
                <ServiceDurationTimerCard
                  booking={booking}
                  mode="elapsed"
                  formattedTimeStr={formattedDates.timeStr}
                />
              )}
              <CustomerSupportSidebarWidget booking={booking} />
            </>
          ) : (
            <>
              <ServiceDurationTimerCard
                booking={booking}
                mode="elapsed"
                formattedTimeStr={formattedDates.timeStr}
              />
              <BookingPaymentSummaryCard booking={booking} variant="sidebar" />
              <StaffSidebarWorkflowPanel
                booking={booking}
                onAdvanceStatus={onAdvanceStatus}
                isAdvancingStatus={isAdvancingStatus}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

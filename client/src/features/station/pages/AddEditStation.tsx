import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { AlertTriangle, Info, Save } from "lucide-react"
import { Stepper } from "@/shared/components/stepper"
import { ADD_STATION_STEPPER } from "../config/stepper.config"
import { stationApi } from "@/shared/apis/station.api"
import { useStationStore } from "../store/station.store"
import { getErrorMessage } from "@/shared/utils/error"
import { STATION_STATUS, MAX_STATIONS_PER_OWNER } from "../types"
import type { ExtraServiceInput, StationDetail, StationImage } from "../types"

import {
  StationDetailsForm,
  AvailabilityForm,
  PricingConfigurationForm,
  ExtraServicesForm,
  ReviewSubmit,
} from "../components/station-forms"

import type { StationDetailsFormData, AvailabilityFormData } from "../schemas/station.schema"
import type { PricingItem } from "../components/station-forms/PricingConfigurationForm"

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

import { useAuthStore } from "@/features/auth/store/auth.store"

export default function AddEditStation() {
  const navigate = useNavigate()
  const params = useParams<{ stationId?: string }>()
  const [searchParams] = useSearchParams()
  const targetStationId = params.stationId || searchParams.get("editStationId") || null
  const isEditMode = Boolean(targetStationId)

  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    if (user && user.role === "owner" && !user.isVerified) {
      toast.error(
        "Your owner account is pending approval by an administrator before you can create or manage wash stations."
      )
      navigate("/owner/stations")
      return
    }

    if (!isEditMode && user && user.role === "owner" && user.isVerified) {
      const ownerId = user.ownerId || user.id
      if (!ownerId) return
      stationApi
        .getStations({ ownerId, limit: 1 })
        .then((res) => {
          const count = res.statusCounts?.all ?? res.pagination?.total ?? 0
          if (count >= MAX_STATIONS_PER_OWNER) {
            toast.error(
              `You have reached the maximum limit of ${MAX_STATIONS_PER_OWNER} stations per owner.`
            )
            navigate("/owner/stations", { replace: true })
          }
        })
        .catch(() => {
          // Server will enforce limit on submit if preflight check fails
        })
    }
  }, [user, isEditMode, navigate])

  const draftStorageKey = `washqueue:station-create-draft:${user?.id || "anon"}`

  const [activeStep, setActiveStep] = useState<number>(1)
  const [stationId, setStationId] = useState<string | null>(targetStationId)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false)

  const [stationStatus, setStationStatus] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState<string | null>(null)
  const [existingImages, setExistingImages] = useState<StationImage[]>([])

  const [stationDetails, setStationDetails] = useState<StationDetailsFormData | null>(null)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [deletedImagePublicIds, setDeletedImagePublicIds] = useState<string[]>([])
  const [availability, setAvailability] = useState<
    (AvailabilityFormData & { holidays?: { date: string; reason?: string }[] }) | null
  >(null)
  const [pricing, setPricing] = useState<PricingItem[]>([])
  const [extraServicesData, setExtraServicesData] = useState<{
    amenities: string[]
    extraServices: ExtraServiceInput[]
  } | null>(null)
  const [dirtySteps, setDirtySteps] = useState<Set<number>>(() => new Set())
  const isSubmittingRef = useRef(false)
  const setSelectedStation = useStationStore((state) => state.setSelectedStation)

  const hydrateFromDetail = useCallback((detail: StationDetail) => {
    const s = detail.station
    setStationId(s.id)
    setStationStatus(s.status)
    setRejectionReason(s.rejectionReason || null)
    setExistingImages(s.images || [])
    setDeletedImagePublicIds([])
    setImageFiles([])
    setDirtySteps(new Set())

    setStationDetails({
      name: s.name,
      phone: s.contact?.phone || "",
      email: s.contact?.email || "",
      description: s.description || "",
      street: s.address?.street || "",
      city: s.address?.city || "",
      district: s.address?.district || "",
      state: s.address?.state || "",
      country: s.address?.country || "India",
      pincode: s.address?.pincode || "",
      latitude: s.location?.latitude || 0,
      longitude: s.location?.longitude || 0,
    })

    setAvailability({
      operatingHours: s.operatingHours || [],
      holidays: s.holidays
        ? s.holidays.map((h) => ({ date: String(h.date), reason: h.reason }))
        : [],
      bays: Math.max(1, s.slotConfig?.bays || 2),
      windowDurationMins: Math.max(5, s.slotConfig?.windowDurationMins || 30),
      capacityPerWindow: Math.max(1, s.slotConfig?.capacityPerWindow || 1),
      walkInReservedSlots: s.slotConfig?.walkInReservedSlots ?? 0,
      maxAdvanceBookingDays: Math.max(1, s.slotConfig?.maxAdvanceBookingDays || 7),
      allowWalkIns: s.slotConfig?.allowWalkIns ?? true,
    })

    if (detail.pricing && detail.pricing.length > 0) {
      setPricing(
        detail.pricing.map((p) => ({
          vehicleClassId: p.vehicleClassId,
          halfWashPrice: p.halfWashPrice,
          fullWashPrice: p.fullWashPrice,
          isActive: p.isActive,
        }))
      )
    }

    if (s.amenities || detail.extraServices) {
      setExtraServicesData({
        amenities: s.amenities || [],
        extraServices: (detail.extraServices || []).map((es) => ({
          id: es.id,
          name: es.name,
          description: es.description || "",
          pricing: es.pricing || [],
          isActive: es.isActive ?? true,
        })),
      })
    }

    if (s.status === STATION_STATUS.DRAFT) {
      if (s.name && s.operatingHours?.length && detail.pricing?.length) {
        setActiveStep(4)
      } else if (s.name && s.operatingHours?.length) {
        setActiveStep(3)
      } else if (s.name) {
        setActiveStep(2)
      }
    }
  }, [])

  // Hydrate Create Mode from localStorage draft if present
  useEffect(() => {
    if (isEditMode) return
    let ignore = false

    const restoreLocalDraft = async () => {
      await Promise.resolve()
      if (ignore) return
      try {
        const raw = localStorage.getItem(draftStorageKey)
        if (!raw) return
        const parsed = JSON.parse(raw) as {
          activeStep?: number
          stationDetails?: StationDetailsFormData | null
          availability?:
            (AvailabilityFormData & { holidays?: { date: string; reason?: string }[] }) | null
          pricing?: PricingItem[]
          extraServicesData?: { amenities: string[]; extraServices: ExtraServiceInput[] } | null
        }
        if (parsed.stationDetails) setStationDetails(parsed.stationDetails)
        if (parsed.availability) setAvailability(parsed.availability)
        if (Array.isArray(parsed.pricing)) setPricing(parsed.pricing)
        if (parsed.extraServicesData) setExtraServicesData(parsed.extraServicesData)
        if (parsed.activeStep && parsed.activeStep >= 1 && parsed.activeStep <= 5) {
          setActiveStep(parsed.activeStep)
        }
        setHasRestoredDraft(true)
      } catch {
        // Ignore malformed local draft
      }
    }

    void restoreLocalDraft()
    return () => {
      ignore = true
    }
  }, [isEditMode, draftStorageKey])

  // Persist Create Mode state to localStorage whenever form sections change
  useEffect(() => {
    if (isEditMode) return
    if (!stationDetails && !availability && pricing.length === 0 && !extraServicesData) return
    try {
      localStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          activeStep,
          stationDetails,
          availability,
          pricing,
          extraServicesData,
        })
      )
    } catch {
      // Ignore quota errors
    }
  }, [
    isEditMode,
    draftStorageKey,
    activeStep,
    stationDetails,
    availability,
    pricing,
    extraServicesData,
  ])

  const clearLocalDraft = useCallback(() => {
    try {
      localStorage.removeItem(draftStorageKey)
    } catch {
      // Ignore storage errors
    }
    setHasRestoredDraft(false)
    setStationDetails(null)
    setImageFiles([])
    setExistingImages([])
    setDeletedImagePublicIds([])
    setAvailability(null)
    setPricing([])
    setExtraServicesData(null)
    setActiveStep(1)
  }, [draftStorageKey])

  useEffect(() => {
    if (!targetStationId) return

    let ignore = false
    const loadStationData = async () => {
      const cachedSelected = useStationStore.getState().selectedStation
      if (cachedSelected && cachedSelected.station.id === targetStationId) {
        await Promise.resolve()
        if (!ignore) hydrateFromDetail(cachedSelected)
        return
      }

      setIsLoading(true)
      try {
        const detail = await stationApi.getStationById(targetStationId)
        if (ignore) return
        setSelectedStation(detail)
        hydrateFromDetail(detail)
      } catch (err) {
        if (ignore) return
        const msg = getErrorMessage(err, "Failed to load station for editing.")
        setError(msg)
        toast.error(msg)
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    void loadStationData()
    return () => {
      ignore = true
    }
  }, [targetStationId, hydrateFromDetail, setSelectedStation])

  const markStepDirty = useCallback((stepNum: number) => {
    setDirtySteps((prev) => {
      if (prev.has(stepNum)) return prev
      const next = new Set(prev)
      next.add(stepNum)
      return next
    })
  }, [])

  const sanitizeExtraServices = (services: ExtraServiceInput[]) =>
    services
      .filter((s) => s.name.trim().length >= 2 && !s.isDeleted)
      .map((s) => ({
        ...s,
        id: s.id && OBJECT_ID_REGEX.test(s.id) ? s.id : undefined,
        pricing: s.pricing.filter((p) => OBJECT_ID_REGEX.test(p.vehicleClassId)),
      }))
      .filter((s) => s.pricing.length > 0)

  const normalizeSlotConfig = (
    avail: AvailabilityFormData & { holidays?: { date: string; reason?: string }[] }
  ) => ({
    bays: Number(avail.bays) || 1,
    windowDurationMins: Number(avail.windowDurationMins) || 30,
    capacityPerWindow: Number(avail.capacityPerWindow) || 1,
    walkInReservedSlots: Number(avail.walkInReservedSlots) || 0,
    maxAdvanceBookingDays: Number(avail.maxAdvanceBookingDays) || 7,
    allowWalkIns: Boolean(avail.allowWalkIns),
  })

  const handleStep1Submit = async (
    data: StationDetailsFormData,
    images: File[],
    remainingExistingImages: StationImage[],
    deletedPublicIds: string[]
  ) => {
    setError(null)
    setStationDetails(data)
    setImageFiles(images)
    setExistingImages(remainingExistingImages)
    setDeletedImagePublicIds(deletedPublicIds)
    if (isEditMode) markStepDirty(1)
    setActiveStep(2)
  }

  const handleStep2Submit = async (
    data: AvailabilityFormData & { holidays?: { date: string; reason?: string }[] }
  ) => {
    setError(null)
    setAvailability(data)
    if (isEditMode) markStepDirty(2)
    setActiveStep(3)
  }

  const handleStep3Submit = async (pricingList: PricingItem[]) => {
    setError(null)
    setPricing(pricingList)

    const validPricing = pricingList.filter((p) => OBJECT_ID_REGEX.test(p.vehicleClassId))
    if (validPricing.length === 0) {
      const msg = "Please configure pricing for at least one valid vehicle class."
      setError(msg)
      toast.error(msg)
      return
    }

    if (isEditMode) markStepDirty(3)
    setActiveStep(4)
  }

  const handleStep4Submit = async (data: {
    amenities: string[]
    extraServices: ExtraServiceInput[]
  }) => {
    setError(null)
    setExtraServicesData(data)
    if (isEditMode) markStepDirty(4)
    setActiveStep(5)
  }

  const buildCreateFormData = (): FormData | null => {
    if (!stationDetails || !availability) return null
    const validPricing = pricing.filter((p) => OBJECT_ID_REGEX.test(p.vehicleClassId))
    const cleanedExtraServices = sanitizeExtraServices(extraServicesData?.extraServices || [])

    const formData = new FormData()
    formData.append("name", stationDetails.name)
    formData.append("description", stationDetails.description || "")
    formData.append(
      "contact",
      JSON.stringify({ phone: stationDetails.phone, email: stationDetails.email })
    )
    formData.append(
      "location",
      JSON.stringify({ latitude: stationDetails.latitude, longitude: stationDetails.longitude })
    )
    formData.append(
      "address",
      JSON.stringify({
        street: stationDetails.street,
        city: stationDetails.city,
        district: stationDetails.district || "",
        state: stationDetails.state,
        country: stationDetails.country,
        pincode: stationDetails.pincode,
      })
    )
    formData.append("images", JSON.stringify(existingImages))
    imageFiles.forEach((file) => formData.append("images", file))

    formData.append("operatingHours", JSON.stringify(availability.operatingHours))
    formData.append("holidays", JSON.stringify(availability.holidays || []))
    formData.append("slotConfig", JSON.stringify(normalizeSlotConfig(availability)))
    formData.append("pricing", JSON.stringify(validPricing))
    formData.append("amenities", JSON.stringify(extraServicesData?.amenities || []))
    formData.append("extraServices", JSON.stringify(cleanedExtraServices))
    formData.append("submitForReview", "true")

    return formData
  }

  const flushUnifiedEdit = async (submitForReview = false): Promise<StationDetail | null> => {
    if (!stationId) return null

    const formData = new FormData()
    let hasPayload = false

    if (dirtySteps.has(1) && stationDetails) {
      hasPayload = true
      formData.append("name", stationDetails.name)
      formData.append("description", stationDetails.description || "")
      formData.append(
        "contact",
        JSON.stringify({ phone: stationDetails.phone, email: stationDetails.email })
      )
      formData.append(
        "location",
        JSON.stringify({ latitude: stationDetails.latitude, longitude: stationDetails.longitude })
      )
      formData.append(
        "address",
        JSON.stringify({
          street: stationDetails.street,
          city: stationDetails.city,
          district: stationDetails.district || "",
          state: stationDetails.state,
          country: stationDetails.country,
          pincode: stationDetails.pincode,
        })
      )
      formData.append("images", JSON.stringify(existingImages))
      imageFiles.forEach((file) => formData.append("images", file))
      if (deletedImagePublicIds.length > 0) {
        formData.append("deletedImagePublicIds", JSON.stringify(deletedImagePublicIds))
      }
    }

    if (dirtySteps.has(2) && availability) {
      hasPayload = true
      formData.append("operatingHours", JSON.stringify(availability.operatingHours))
      formData.append("holidays", JSON.stringify(availability.holidays || []))
      formData.append("slotConfig", JSON.stringify(normalizeSlotConfig(availability)))
    }

    if (dirtySteps.has(3)) {
      const validPricing = pricing.filter((p) => OBJECT_ID_REGEX.test(p.vehicleClassId))
      if (validPricing.length > 0) {
        hasPayload = true
        formData.append("pricing", JSON.stringify(validPricing))
      }
    }

    if (dirtySteps.has(4) && extraServicesData) {
      hasPayload = true
      const cleanedExtraServices = sanitizeExtraServices(extraServicesData.extraServices)
      formData.append("amenities", JSON.stringify(extraServicesData.amenities))
      formData.append("extraServices", JSON.stringify(cleanedExtraServices))
    }

    if (submitForReview) {
      hasPayload = true
      formData.append("submitForReview", "true")
    }

    if (!hasPayload) return null

    const updatedDetail = await stationApi.updateStation(stationId, formData)
    if (updatedDetail?.station?.images) {
      setExistingImages(updatedDetail.station.images)
    }
    setImageFiles([])
    setDeletedImagePublicIds([])
    setDirtySteps(new Set())
    if (updatedDetail) {
      setSelectedStation(updatedDetail)
    }
    return updatedDetail
  }

  const handleSaveEditChanges = async () => {
    if (!stationId || dirtySteps.size === 0 || isSubmittingRef.current) return
    isSubmittingRef.current = true
    setIsLoading(true)
    setError(null)
    try {
      await flushUnifiedEdit(false)
      toast.success("Station changes saved!")
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to save station changes.")
      setError(msg)
      toast.error(msg)
    } finally {
      isSubmittingRef.current = false
      setIsLoading(false)
    }
  }

  const handleFinalSubmit = async () => {
    if (isSubmittingRef.current) return

    if (!isEditMode) {
      if (!stationDetails) {
        toast.error("Please complete Basic Info first.")
        setActiveStep(1)
        return
      }
      if (imageFiles.length + existingImages.length === 0) {
        toast.error("Please add at least one station image in Step 1 before submitting.")
        setActiveStep(1)
        return
      }
      if (!availability) {
        toast.error("Please configure Availability & Slots first.")
        setActiveStep(2)
        return
      }
      const validPricing = pricing.filter((p) => OBJECT_ID_REGEX.test(p.vehicleClassId))
      if (validPricing.length === 0) {
        toast.error("Please configure pricing for at least one vehicle class.")
        setActiveStep(3)
        return
      }

      const formData = buildCreateFormData()
      if (!formData) return

      isSubmittingRef.current = true
      setIsLoading(true)
      setError(null)
      try {
        await stationApi.createStation(formData)
        clearLocalDraft()
        toast.success("Station created and submitted for review!")
        navigate("/owner/stations")
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to create station.")
        setError(msg)
        toast.error(msg)
      } finally {
        isSubmittingRef.current = false
        setIsLoading(false)
      }
      return
    }

    if (!stationId) {
      toast.error("Station ID missing. Cannot submit.")
      return
    }

    const shouldSubmitForReview =
      stationStatus === STATION_STATUS.DRAFT || stationStatus === STATION_STATUS.REJECTED

    if (!shouldSubmitForReview && dirtySteps.size === 0) {
      toast.info("No changes to submit.")
      return
    }

    isSubmittingRef.current = true
    setIsLoading(true)
    setError(null)

    try {
      await flushUnifiedEdit(shouldSubmitForReview)
      toast.success(
        shouldSubmitForReview
          ? "Station submitted for review successfully!"
          : "Station updates saved successfully!"
      )

      if (user?.role === "manager") {
        navigate(`/manager/station/${stationId}`)
      } else {
        navigate("/owner/stations")
      }
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to submit station updates.")
      setError(msg)
      toast.error(msg)
    } finally {
      isSubmittingRef.current = false
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    if (user?.role === "manager") {
      navigate(stationId ? `/manager/station/${stationId}` : "/manager/station")
    } else {
      navigate("/owner/stations")
    }
  }

  const stepperHeading =
    stationStatus === STATION_STATUS.REJECTED
      ? "Retry Station Setup"
      : isEditMode
        ? "Edit Wash Station"
        : "Add Wash Station"

  const stepperDescription =
    stationStatus === STATION_STATUS.REJECTED
      ? "Review & update required details to resubmit your station."
      : isEditMode
        ? "Update station details, operating hours, pricing, and services."
        : "Setup station details, availability, pricing and services."

  return (
    <div className="w-full max-w-[1650px] mx-auto flex flex-col lg:flex-row items-start justify-center gap-6 lg:gap-16 px-4 py-8 sm:px-8">
      <div className="w-full lg:w-auto lg:sticky lg:top-8 shrink-0">
        <Stepper
          steps={ADD_STATION_STEPPER}
          currentStep={activeStep}
          setActiveStep={setActiveStep}
          heading={stepperHeading}
          description={stepperDescription}
          footerNote={
            isEditMode
              ? "Station updates will be sent for review."
              : "Application will be reviewed before activation."
          }
        />
      </div>

      <div className="grow max-w-6xl bg-transparent sm:bg-card border-0 sm:border border-border rounded-none sm:rounded-3xl p-4 sm:p-8 md:p-10 shadow-none sm:shadow-2xl relative z-10 w-full max-h-none sm:max-h-210 overflow-y-visible sm:overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
        {stationStatus === STATION_STATUS.REJECTED && (
          <div className="mb-6 p-4 border border-destructive/30 bg-destructive/10 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-destructive">
                Station Application Rejected
              </h4>
              <p className="text-xs text-destructive/90 mt-1 leading-relaxed">
                {rejectionReason ||
                  "Your previous station application was rejected. Please review and update the required information below, then click Submit in Step 5."}
              </p>
            </div>
          </div>
        )}

        {stationStatus === STATION_STATUS.DRAFT && (
          <div className="mb-6 p-4 border border-primary/30 bg-primary/10 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-primary">Resuming Saved Draft</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                You are continuing the setup for your drafted wash station. You can edit any step
                below.
              </p>
            </div>
          </div>
        )}

        {!isEditMode && hasRestoredDraft && (
          <div className="mb-6 p-3.5 sm:p-4 border border-primary/30 bg-primary/10 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-primary">
                  Restored Unsubmitted Local Draft
                </h4>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                  Your progress is saved locally until you review and submit on the final step.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearLocalDraft}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
            >
              Discard Draft
            </button>
          </div>
        )}

        {isEditMode && stationStatus === STATION_STATUS.ACTIVE && (
          <div className="mb-6 p-4 border border-success/30 bg-success/10 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-success shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-success">Editing Active Station</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Updating your station will save your changes and resubmit your station for admin
                review.
              </p>
            </div>
          </div>
        )}

        {isEditMode && dirtySteps.size > 0 && (
          <div className="mb-6 p-3.5 sm:p-4 border border-warning/30 bg-warning/10 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-foreground">
                  Unsaved changes in {dirtySteps.size}{" "}
                  {dirtySteps.size === 1 ? "section" : "sections"}
                </h4>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                  Your edits are preserved while switching steps until you save or cancel.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveEditChanges}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isLoading ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 border border-destructive/20 bg-destructive/10 rounded-2xl text-destructive text-sm">
            {error}
          </div>
        )}

        {activeStep === 1 && (
          <StationDetailsForm
            initialValues={{
              ...stationDetails,
              images: imageFiles,
              existingImages: existingImages,
            }}
            onSubmit={handleStep1Submit}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        )}

        {activeStep === 2 && (
          <AvailabilityForm
            initialValues={availability || undefined}
            onSubmit={handleStep2Submit}
            onBack={() => setActiveStep(1)}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        )}

        {activeStep === 3 && (
          <PricingConfigurationForm
            initialValues={pricing}
            onSubmit={handleStep3Submit}
            onBack={() => setActiveStep(2)}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        )}

        {activeStep === 4 && (
          <ExtraServicesForm
            initialValues={extraServicesData || undefined}
            pricing={pricing}
            onSubmit={handleStep4Submit}
            onBack={() => setActiveStep(3)}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        )}

        {activeStep === 5 && (
          <ReviewSubmit
            stationDetails={stationDetails || undefined}
            imageFiles={imageFiles}
            existingImages={existingImages}
            availability={availability || undefined}
            pricing={pricing}
            extraServicesData={extraServicesData || undefined}
            isEditMode={isEditMode}
            onEditStep={(stepNum) => setActiveStep(stepNum)}
            onBack={() => setActiveStep(4)}
            onCancel={handleCancel}
            onSubmit={handleFinalSubmit}
            isLoading={isLoading}
            error={error}
          />
        )}
      </div>
    </div>
  )
}

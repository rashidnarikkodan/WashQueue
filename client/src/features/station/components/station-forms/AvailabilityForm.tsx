import { useState, useEffect } from "react"
import { Clock, Calendar, Info, ArrowLeft, ArrowRight, X, Plus, Coffee, Trash2 } from "lucide-react"
import FormInput from "@/shared/components/form/FormInput"
import FormSwitch from "@/shared/components/form/FormSwitch"
import DatePicker from "@/shared/components/form/DatePicker"
import { availabilitySchema, type AvailabilityFormData } from "../../schemas/station.schema"

interface AvailabilityFormProps {
  initialValues?: Partial<AvailabilityFormData> & { holidays?: { date: string; reason?: string }[] }
  onSubmit: (
    data: AvailabilityFormData & { holidays?: { date: string; reason?: string }[] }
  ) => void
  onBack: () => void
  onCancel?: () => void
  isLoading?: boolean
}

const DEFAULT_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

export default function AvailabilityForm({
  initialValues,
  onSubmit,
  onBack,
  onCancel,
  isLoading = false,
}: AvailabilityFormProps) {
  const [formData, setFormData] = useState<AvailabilityFormData>({
    operatingHours:
      initialValues?.operatingHours && initialValues.operatingHours.length > 0
        ? initialValues.operatingHours
        : DEFAULT_DAYS.map((day) => ({
            day,
            open: "09:00",
            close: "18:00",
            isClosed: false,
            breaks: [],
          })),
    bays: initialValues?.bays && initialValues.bays > 0 ? Number(initialValues.bays) : 2,
    windowDurationMins:
      initialValues?.windowDurationMins && initialValues.windowDurationMins > 0
        ? Number(initialValues.windowDurationMins)
        : 30,
    capacityPerWindow:
      initialValues?.capacityPerWindow && initialValues.capacityPerWindow > 0
        ? Number(initialValues.capacityPerWindow)
        : 1,
    walkInReservedSlots:
      initialValues?.walkInReservedSlots !== undefined
        ? Number(initialValues.walkInReservedSlots)
        : 0,
    maxAdvanceBookingDays:
      initialValues?.maxAdvanceBookingDays && initialValues.maxAdvanceBookingDays > 0
        ? Number(initialValues.maxAdvanceBookingDays)
        : 7,
    allowWalkIns: initialValues?.allowWalkIns ?? true,
  })

  const [applySameSchedule, setApplySameSchedule] = useState(false)
  const [holidays, setHolidays] = useState<{ date: string; reason?: string }[]>(
    initialValues?.holidays || []
  )
  const [newHolidayDate, setNewHolidayDate] = useState("")
  const [newHolidayReason, setNewHolidayReason] = useState("")

  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (initialValues) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        operatingHours:
          initialValues.operatingHours && initialValues.operatingHours.length > 0
            ? initialValues.operatingHours
            : DEFAULT_DAYS.map((day) => ({
                day,
                open: "09:00",
                close: "18:00",
                isClosed: false,
                breaks: [],
              })),
        bays: initialValues.bays && initialValues.bays > 0 ? Number(initialValues.bays) : 2,
        windowDurationMins:
          initialValues.windowDurationMins && initialValues.windowDurationMins > 0
            ? Number(initialValues.windowDurationMins)
            : 30,
        capacityPerWindow:
          initialValues.capacityPerWindow && initialValues.capacityPerWindow > 0
            ? Number(initialValues.capacityPerWindow)
            : 1,
        walkInReservedSlots:
          initialValues.walkInReservedSlots !== undefined
            ? Number(initialValues.walkInReservedSlots)
            : 0,
        maxAdvanceBookingDays:
          initialValues.maxAdvanceBookingDays && initialValues.maxAdvanceBookingDays > 0
            ? Number(initialValues.maxAdvanceBookingDays)
            : 7,
        allowWalkIns: initialValues.allowWalkIns ?? true,
      })
      if (initialValues.holidays) {
        setHolidays(initialValues.holidays)
      }
    }
  }, [initialValues])

  useEffect(() => {
    if (applySameSchedule && formData.operatingHours.length > 0) {
      const first = formData.operatingHours[0]
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData((prev) => ({
        ...prev,
        operatingHours: prev.operatingHours.map((item) => ({
          ...item,
          open: first.open,
          close: first.close,
          breaks: first.breaks ? [...first.breaks] : [],
        })),
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applySameSchedule])

  const handleDayStatusChange = (index: number, isOpen: boolean) => {
    setFormData((prev) => {
      const next = [...prev.operatingHours]
      next[index] = { ...next[index], isClosed: !isOpen }
      return { ...prev, operatingHours: next }
    })
  }

  const handleTimeChange = (index: number, field: "open" | "close", value: string) => {
    setFormData((prev) => {
      const next = [...prev.operatingHours]
      next[index] = { ...next[index], [field]: value }

      if (applySameSchedule) {
        return {
          ...prev,
          operatingHours: next.map((item) => ({ ...item, [field]: value })),
        }
      }
      return { ...prev, operatingHours: next }
    })
  }

  const handleRemoveBreak = (dayIndex: number, breakIndex: number) => {
    setFormData((prev) => {
      const next = [...prev.operatingHours]
      const currentBreaks = next[dayIndex].breaks || []
      next[dayIndex] = {
        ...next[dayIndex],
        breaks: currentBreaks.filter((_, idx) => idx !== breakIndex),
      }
      return { ...prev, operatingHours: next }
    })
  }

  const handleBreakChange = (
    dayIndex: number,
    breakIndex: number,
    field: "name" | "start" | "end",
    value: string
  ) => {
    setFormData((prev) => {
      const next = [...prev.operatingHours]
      const currentBreaks = [...(next[dayIndex].breaks || [])]
      currentBreaks[breakIndex] = {
        ...currentBreaks[breakIndex],
        [field]: value,
      }
      next[dayIndex] = { ...next[dayIndex], breaks: currentBreaks }
      return { ...prev, operatingHours: next }
    })
  }

  const handleFieldChange = (field: keyof AvailabilityFormData, value: number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleAddHoliday = () => {
    if (!newHolidayDate) return
    setHolidays((prev) => [...prev, { date: newHolidayDate, reason: newHolidayReason }])
    setNewHolidayDate("")
    setNewHolidayReason("")
  }

  const handleRemoveHoliday = (index: number) => {
    setHolidays((prev) => prev.filter((_, idx) => idx !== index))
  }

  const [formError, setFormError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const validation = availabilitySchema.safeParse(formData)
    const errMap: Record<string, string> = {}

    if (!validation.success) {
      validation.error.issues.forEach((issue) => {
        const path = String(issue.path[0])
        if (path) errMap[path] = issue.message
      })
    }

    if (formData.walkInReservedSlots > formData.capacityPerWindow) {
      errMap.walkInReservedSlots = "Walk-in reserved slots cannot exceed total window capacity"
    }

    const openDays = formData.operatingHours.filter((h) => !h.isClosed)
    if (openDays.length === 0) {
      setFormError("At least one operating day must be open.")
      return
    }

    for (const day of openDays) {
      if (!day.open || !day.close) {
        setFormError(`Opening and closing times are required for ${day.day}.`)
        return
      }
      if (day.open >= day.close) {
        setFormError(`Opening time must be earlier than closing time for ${day.day}.`)
        return
      }

      if (day.breaks && day.breaks.length > 0) {
        for (const brk of day.breaks) {
          if (brk.start >= brk.end) {
            setFormError(`Break start time must be earlier than end time on ${day.day}.`)
            return
          }
          if (brk.start < day.open || brk.end > day.close) {
            setFormError(
              `Break time (${brk.start} - ${brk.end}) must be within open hours (${day.open} - ${day.close}) on ${day.day}.`
            )
            return
          }
        }
      }
    }

    if (Object.keys(errMap).length > 0) {
      setErrors(errMap)
      setFormError("Please fix the highlighted field errors below.")
      return
    }

    setErrors({})
    setFormError(null)
    onSubmit({
      ...validation.data!,
      holidays,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 text-left">
      <div className="space-y-2 border-b border-border pb-6">
        <span className="text-[12px] font-bold tracking-[2.4px] text-primary uppercase">
          STEP 2 OF 5
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
          Set Station Availability
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground font-normal">
          Define working days and operating hours for your service hub.
        </p>
      </div>

      {formError && (
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-sm font-semibold flex items-center gap-2">
          <span>{formError}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-2xl bg-muted/40 border border-border gap-3">
        <div>
          <h4 className="text-sm font-bold text-foreground">Quick Setup</h4>
          <p className="text-xs text-muted-foreground">Uniform scheduling across all active days</p>
        </div>
        <FormSwitch
          label="Apply same schedule for all days"
          checked={applySameSchedule}
          onChange={setApplySameSchedule}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
          <Clock size={16} className="text-primary" />
          <span>AVAILABLE DAYS & OFF DAYS</span>
        </div>

        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-4 px-6 py-3.5 bg-muted/60 text-[11px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border">
            <div>DAY</div>
            <div>STATUS</div>
            <div>OPENING</div>
            <div>CLOSING</div>
          </div>

          <div className="divide-y divide-border">
            {formData.operatingHours.map((item, idx) => (
              <div
                key={item.day}
                className="px-6 py-4 hover:bg-muted/30 transition-colors space-y-3"
              >
                <div className="grid grid-cols-4 items-center">
                  <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <span>{item.day}</span>
                    {item.breaks && item.breaks.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-warning/15 text-warning border border-warning/30">
                        {item.breaks.length} Break{item.breaks.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <div>
                    <FormSwitch
                      label={item.isClosed ? "Closed" : "Open"}
                      checked={!item.isClosed}
                      onChange={(isOpen) => handleDayStatusChange(idx, isOpen)}
                    />
                  </div>
                  <div>
                    <input
                      type="time"
                      disabled={item.isClosed}
                      value={item.open}
                      onChange={(e) => handleTimeChange(idx, "open", e.target.value)}
                      className="bg-muted text-foreground text-xs font-semibold px-3 py-2 rounded-lg border border-border outline-none focus:border-primary disabled:opacity-40"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="time"
                      disabled={item.isClosed}
                      value={item.close}
                      onChange={(e) => handleTimeChange(idx, "close", e.target.value)}
                      className="bg-muted text-foreground text-xs font-semibold px-3 py-2 rounded-lg border border-border outline-none focus:border-primary disabled:opacity-40"
                    />
                    {!item.isClosed && (
                      <button
                        type="button"
                        disabled
                        className="px-2.5 py-1 rounded-lg bg-muted text-muted-foreground border border-border text-xs font-semibold flex items-center gap-1 opacity-50 cursor-not-allowed"
                        title="Break configuration is disabled"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Break</span>
                      </button>
                    )}
                  </div>
                </div>

                {!item.isClosed && item.breaks && item.breaks.length > 0 && (
                  <div className="pl-4 border-l-2 border-warning/40 space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-warning">
                      <Coffee className="w-3.5 h-3.5 text-warning" />
                      <span>Configured Breaks for {item.day}</span>
                    </div>

                    <div className="space-y-2">
                      {item.breaks.map((brk, bIdx) => (
                        <div
                          key={bIdx}
                          className="flex flex-wrap items-center gap-3 p-2.5 rounded-xl bg-muted/40 border border-border"
                        >
                          <input
                            type="text"
                            placeholder="Break label (e.g. Lunch Break)"
                            value={brk.name || ""}
                            onChange={(e) => handleBreakChange(idx, bIdx, "name", e.target.value)}
                            className="flex-1 min-w-[140px] bg-muted text-foreground text-xs font-medium px-3 py-1.5 rounded-lg border border-border outline-none focus:border-primary"
                          />

                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>Start:</span>
                            <input
                              type="time"
                              value={brk.start}
                              onChange={(e) =>
                                handleBreakChange(idx, bIdx, "start", e.target.value)
                              }
                              className="bg-muted text-foreground text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-border outline-none focus:border-primary"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>End:</span>
                            <input
                              type="time"
                              value={brk.end}
                              onChange={(e) => handleBreakChange(idx, bIdx, "end", e.target.value)}
                              className="bg-muted text-foreground text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-border outline-none focus:border-primary"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveBreak(idx, bIdx)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                            title="Remove break"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
          <Info size={16} className="text-primary" />
          <span>TIME WINDOW & BAYS CONFIGURATION</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormInput
            label="NUMBER OF BAYS"
            type="number"
            placeholder="2"
            value={
              formData.bays === undefined ||
              formData.bays === null ||
              isNaN(formData.bays) ||
              (formData.bays as unknown) === ""
                ? ""
                : formData.bays
            }
            onChange={(e) =>
              handleFieldChange(
                "bays",
                e.target.value === "" ? ("" as unknown as number) : Number(e.target.value)
              )
            }
            error={errors.bays}
          />
          <FormInput
            label="WINDOW DURATION (MINS)"
            type="number"
            placeholder="30"
            value={
              formData.windowDurationMins === undefined ||
              formData.windowDurationMins === null ||
              isNaN(formData.windowDurationMins) ||
              (formData.windowDurationMins as unknown) === ""
                ? ""
                : formData.windowDurationMins
            }
            onChange={(e) =>
              handleFieldChange(
                "windowDurationMins",
                e.target.value === "" ? ("" as unknown as number) : Number(e.target.value)
              )
            }
            error={errors.windowDurationMins}
          />
          <FormInput
            label="WALK-IN RESERVED SLOTS"
            type="number"
            placeholder="0"
            value={
              formData.walkInReservedSlots === undefined ||
              formData.walkInReservedSlots === null ||
              isNaN(formData.walkInReservedSlots) ||
              (formData.walkInReservedSlots as unknown) === ""
                ? ""
                : formData.walkInReservedSlots
            }
            onChange={(e) =>
              handleFieldChange(
                "walkInReservedSlots",
                e.target.value === "" ? ("" as unknown as number) : Number(e.target.value)
              )
            }
            error={errors.walkInReservedSlots}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="CAPACITY PER WINDOW"
            type="number"
            placeholder="1"
            value={
              formData.capacityPerWindow === undefined ||
              formData.capacityPerWindow === null ||
              isNaN(formData.capacityPerWindow) ||
              (formData.capacityPerWindow as unknown) === ""
                ? ""
                : formData.capacityPerWindow
            }
            onChange={(e) =>
              handleFieldChange(
                "capacityPerWindow",
                e.target.value === "" ? ("" as unknown as number) : Number(e.target.value)
              )
            }
            error={errors.capacityPerWindow}
          />
          <FormInput
            label="MAXIMUM ADVANCED BOOKING DAYS"
            type="number"
            placeholder="7"
            value={
              formData.maxAdvanceBookingDays === undefined ||
              formData.maxAdvanceBookingDays === null ||
              isNaN(formData.maxAdvanceBookingDays) ||
              (formData.maxAdvanceBookingDays as unknown) === ""
                ? ""
                : formData.maxAdvanceBookingDays
            }
            onChange={(e) =>
              handleFieldChange(
                "maxAdvanceBookingDays",
                e.target.value === "" ? ("" as unknown as number) : Number(e.target.value)
              )
            }
            error={errors.maxAdvanceBookingDays}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
            <Calendar size={16} className="text-primary" />
            <span>HOLIDAYS & CLOSURES</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-muted/40 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DatePicker
              value={newHolidayDate}
              onChange={setNewHolidayDate}
              placeholder="Select holiday date"
            />
            <FormInput
              type="text"
              placeholder="Holiday reason (e.g. Christmas)"
              value={newHolidayReason}
              onChange={(e) => setNewHolidayReason(e.target.value)}
            />
            <button
              type="button"
              onClick={handleAddHoliday}
              className="px-4 py-1.5 text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 rounded-lg cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {holidays.map((hol, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2.5 px-4 py-2 rounded-full border border-border bg-muted/40 text-xs font-semibold text-foreground"
            >
              <span>
                {hol.date} {hol.reason ? `- ${hol.reason}` : ""}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveHoliday(idx)}
                className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between items-center border-t border-border pt-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted text-sm font-bold transition-all cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Back to Details</span>
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2.5 rounded-xl border border-destructive/20 text-destructive hover:bg-destructive/10 text-sm font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="flex items-center gap-2 bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 text-sm font-bold px-8 py-2.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>{isLoading ? "Saving..." : "Save & Continue"}</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  )
}

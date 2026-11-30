import { Check } from "lucide-react"
import type { StepperRenderProps } from "./types"

export default function DesktopStepper({
  steps,
  heading,
  description,
  footerNote,
  className = "",
  setActiveStep,
}: StepperRenderProps) {
  return (
    <div
      className={`flex flex-col justify-center min-h-[450px] py-4 lg:py-8 lg:pr-8 text-left space-y-12 ${className}`}
    >
      {(heading || description) && (
        <div className="space-y-10">
          <div className="space-y-4">
            {heading && (
              <h1 className="text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
                {heading}
              </h1>
            )}
            {description && (
              <p className="text-base text-muted-foreground font-medium leading-relaxed max-w-sm">
                {description}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col justify-center space-y-6 max-w-xs">
        {steps.map((step) => {
          const isActive = step.status === "active"
          const isCompleted = step.status === "completed"

          return (
            <div
              key={step.id}
              onClick={() => {
                if (isCompleted) setActiveStep(step.id)
              }}
              className={`flex items-center gap-4 transition-all duration-300 ${
                isActive ? "opacity-100 scale-[1.02]" : "opacity-50"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all border ${
                  isCompleted
                    ? "bg-success border-success text-success-foreground shadow-md shadow-success/10"
                    : isActive
                      ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20"
                      : "border-border bg-transparent text-muted-foreground"
                }`}
              >
                {isCompleted ? <Check size={16} strokeWidth={3} /> : <span>{step.id}</span>}
              </div>

              <div className="flex flex-col">
                <span
                  className={`text-sm font-bold transition-colors ${
                    isActive
                      ? "text-foreground"
                      : isCompleted
                        ? "text-success"
                        : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </span>
                {isActive && (
                  <span className="text-[11px] font-black tracking-widest text-primary uppercase mt-0.5">
                    Active
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {footerNote && (
        <div className="text-xs text-muted-foreground leading-normal font-semibold max-w-xs pt-4 border-t border-border">
          {footerNote}
        </div>
      )}
    </div>
  )
}

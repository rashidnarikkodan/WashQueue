import type { StepperRenderProps } from "./types"

export default function MobileStepper({
  currentStep,
  totalSteps,
  progressPercent,
  activeStep,
  nextStep,
  className = "",
}: StepperRenderProps) {
  return (
    <div className={`w-full max-w-2xl px-4 pt-6 sm:px-0 mb-2 ${className}`}>
      <div className="bg-card/80 border border-border rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <div className="flex items-center gap-1.5">
            <span className="text-primary font-black uppercase tracking-wider">
              Step {currentStep} of {totalSteps}
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-foreground">{activeStep.title}</span>
          </div>
          {nextStep && (
            <span className="text-muted-foreground text-[10px] hidden sm:inline">
              Next: {nextStep.shortTitle}
            </span>
          )}
        </div>

        <div className="relative w-full h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  )
}

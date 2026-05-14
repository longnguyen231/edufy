import { Check } from "lucide-react"

import { cn } from "@/src/lib/utils"

export type StepDefinition = {
  title: string
  description?: string
}

export type StepIndicatorProps = {
  steps: StepDefinition[]
  currentStep: number
  className?: string
}

const StepIndicator = ({ steps, currentStep, className }: StepIndicatorProps) => {
  return (
    <ol
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-stretch sm:gap-6",
        className,
      )}
    >
      {steps.map((step, index) => {
        const status =
          index === currentStep ? "current" : index < currentStep ? "completed" : "upcoming"

        return (
          <li
            key={step.title}
            className={cn(
              "relative flex flex-1 flex-col rounded-2xl border p-4 transition-colors",
              status === "completed" && "border-orange-400 bg-orange-100 shadow-sm",
              status === "current" && "border-orange-100 bg-white",
              status === "upcoming" && "border-orange-100 bg-white",
            )}
            aria-current={status === "current" ? "step" : undefined}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold",
                  status === "completed" && "bg-gradient-to-br from-orange-500 to-amber-500 text-white",
                  status !== "completed" && "bg-orange-100 text-orange-500",
                )}
              >
                {status === "completed" ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <div className="space-y-1">
                <p
                  className={cn(
                    "text-sm font-semibold",
                    status === "completed" ? "text-orange-700" : "text-slate-900",
                  )}
                >
                  {step.title}
                </p>
                {step.description ? (
                  <p className="text-xs text-slate-500">{step.description}</p>
                ) : null}
                {status === "completed" ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                    Đã hoàn tất
                  </span>
                ) : null}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default StepIndicator

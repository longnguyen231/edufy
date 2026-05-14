"use client"

import { Loader2 } from "lucide-react"

import { cn } from "@/src/lib/utils"

type AppLoaderProps = {
  className?: string
  spinnerClassName?: string
}

const AppLoader = ({ className, spinnerClassName }: AppLoaderProps) => {
  return (
    <div
      className={cn(
        "flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-orange-100",
        className,
      )}
    >
      <Loader2 className={cn("h-12 w-12 animate-spin text-primary", spinnerClassName)} aria-hidden="true" />
    </div>
  )
}

export default AppLoader

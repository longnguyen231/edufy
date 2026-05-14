"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

import AppLoader from "@/src/component/ui/AppLoader"

const REDIRECT_DELAY_MS = 900

const HomeRedirectLoader = () => {
  const router = useRouter()

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace("/home")
    }, REDIRECT_DELAY_MS)

    return () => clearTimeout(timeout)
  }, [router])

  return <AppLoader />
}

export default HomeRedirectLoader

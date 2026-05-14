"use client"

import type { ReactNode } from "react"

import Header from "@/src/component/Header"

const TutorLayout = ({ children }: { children: ReactNode }) => {
  return (
    <>
      <Header />
      {children}
    </>
  )
}

export default TutorLayout

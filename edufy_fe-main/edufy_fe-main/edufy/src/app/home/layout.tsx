"use client"

import Header from "@/src/component/Header"
import Footer from "@/src/component/Footer"
import { ReactNode } from "react"

export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="bg-background">
        {children}
      </main>
      <Footer />
    </>
  )
}

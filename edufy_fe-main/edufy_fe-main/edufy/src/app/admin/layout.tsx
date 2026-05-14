import { Inter, Montserrat } from "next/font/google"
import "./globals.css"

import { SidebarProvider } from "@/src/context/admin/SidebarContext"
import { ThemeProvider } from "@/src/context/admin/ThemeContext"
import { Toaster } from "sonner"

const adminBodyFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-admin-body",
})

const adminBrandFont = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-admin-brand",
})

export default function AdminSectionLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <div className={`${adminBodyFont.className} ${adminBrandFont.variable} min-h-screen bg-white dark:bg-gray-900`}>
          {children}
          <Toaster position="top-center" richColors closeButton duration={6000} />
        </div>
      </SidebarProvider>
    </ThemeProvider>
  )
}

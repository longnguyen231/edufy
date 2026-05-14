import type { ReactNode } from "react"

const ForgotPasswordLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="relative min-h-screen bg-[url('/images/bright-study-background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-slate-900/60" aria-hidden />
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl items-center justify-center px-4 py-10">
        <div className="w-full">{children}</div>
      </div>
    </div>
  )
}

export default ForgotPasswordLayout

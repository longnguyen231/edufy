"use client"

import Link from "next/link"
import { GraduationCap } from "lucide-react"

import { Card } from "@/src/component/ui/Card"
import { Separator } from "@/src/component/ui/Separator"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"
import { RegisterForm, type RegisterRole } from "@/src/component/forms/RegisterForm"

const RegisterPage = () => {

    const handleKeycloakLogin = (e: React.MouseEvent) => {
        e.preventDefault()
        getKeycloakLoginUrl()
    }

    return (
        <main className="w-full max-w-3xl mx-auto">
            <Card className="p-8 bg-card/90 backdrop-blur border border-border shadow-xl">
                <div className="mb-8 text-center space-y-4">
                    <Link href="/" className="inline-flex items-center justify-center space-x-2">
                        <GraduationCap className="h-10 w-10 text-primary" />
                        <span className="text-3xl font-black text-primary font-montserrat">Edufy</span>
                    </Link>
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-foreground">
                            Đăng ký tài khoản học viên
                        </h1>
                        <p className="text-muted-foreground">
                            Điền thông tin cá nhân để bắt đầu hành trình học tập cùng Edufy.
                        </p>
                    </div>
                </div>

                <RegisterForm role={"student"} />

                <Separator className="my-8" />
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                        Đã có tài khoản?{" "}
                        <a onClick={handleKeycloakLogin} className="text-primary hover:underline font-medium cursor-pointer">
                            Đăng nhập ngay
                        </a>
                    </p>
                </div>
            </Card>
        </main>
    )
}

export default RegisterPage

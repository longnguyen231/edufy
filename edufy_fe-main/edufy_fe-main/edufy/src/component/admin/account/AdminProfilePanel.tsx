"use client"

import { useEffect, useState } from "react"
import { Loader2, Save, Shield, User, Mail, CheckCircle2, KeyRound } from "lucide-react"
import { useSelector } from "react-redux"
import { toast } from "sonner"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { RootState } from "@/src/redux/store"
import adminProfileService from "@/src/service/admin/admin-profile"
import type { AdminAccount } from "@/src/type/admin/account"
import type { ChangePasswordPayload } from "@/src/type/auth"

const StatPill = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-gradient-to-r from-orange-50 to-orange-100 px-4 py-3 text-sm font-medium text-orange-800 shadow-sm">
    <span className="text-xs uppercase tracking-wide text-orange-600">{label}</span>
    <div className="text-lg font-semibold">{value}</div>
  </div>
)

const AdminProfilePanel = () => {
  const auth = useSelector((state: RootState) => state.auth)
  const adminId = auth.user?.id || ""

  const [profile, setProfile] = useState<AdminAccount | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [passwordForm, setPasswordForm] = useState<ChangePasswordPayload>({ oldPassword: "", newPassword: "" })
  const [isChangingPass, setIsChangingPass] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      if (!adminId) return
      setIsLoading(true)
      try {
        const data = await adminProfileService.getProfile(adminId)
        setProfile(data)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Không tải được hồ sơ.")
      } finally {
        setIsLoading(false)
      }
    }
    fetchProfile()
  }, [adminId])

  const handleProfileChange = (key: keyof AdminAccount, value: string) => {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const handleSaveProfile = async () => {
    if (!adminId || !profile) return
    setIsSaving(true)
    try {
      const updated = await adminProfileService.updateProfile(adminId, {
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
      })
      setProfile(updated)
      toast.success("Đã cập nhật hồ sơ")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không cập nhật được hồ sơ.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleChangePassword = async () => {
    if (!passwordForm.oldPassword || !passwordForm.newPassword) {
      toast.error("Vui lòng nhập đầy đủ mật khẩu cũ/mới")
      return
    }
    setIsChangingPass(true)
    try {
      const message = await adminProfileService.changePassword(passwordForm)
      toast.success(message || "Đã đổi mật khẩu")
      setPasswordForm({ oldPassword: "", newPassword: "" })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không đổi được mật khẩu.")
    } finally {
      setIsChangingPass(false)
    }
  }

  return (
    <div className="space-y-6">
      <ComponentCard title="Hồ sơ admin" desc="Thông tin tài khoản nội bộ hiện tại.">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Đang tải hồ sơ...
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div className="space-y-4 rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-5 shadow-inner">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Xin chào,</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {[profile?.lastName, profile?.firstName].filter(Boolean).join(" ") || profile?.email || "Admin"}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-sm text-slate-700">
                  <span className="font-medium">Họ</span>
                  <input
                    value={profile?.lastName ?? ""}
                    onChange={(e) => handleProfileChange("lastName", e.target.value)}
                    className="w-full rounded-2xl border border-orange-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>
                <label className="space-y-1 text-sm text-slate-700">
                  <span className="font-medium">Tên</span>
                  <input
                    value={profile?.firstName ?? ""}
                    onChange={(e) => handleProfileChange("firstName", e.target.value)}
                    className="w-full rounded-2xl border border-orange-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>
                <label className="md:col-span-2 space-y-1 text-sm text-slate-700">
                  <span className="font-medium">Email</span>
                  <div className="flex items-center gap-2 rounded-2xl border border-orange-200 bg-white px-4 py-3 shadow-sm">
                    <Mail className="h-4 w-4 text-orange-500" />
                    <input
                      type="email"
                      value={profile?.email ?? ""}
                      onChange={(e) => handleProfileChange("email", e.target.value)}
                      className="w-full text-sm text-slate-800 focus:outline-none"
                    />
                    {profile?.emailVerified && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                  </div>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatPill label="Vai trò" value={profile?.roles?.join(", ") || "—"} />
                <StatPill label="Trạng thái" value={profile?.enabled ? "Hoạt động" : "Đã vô hiệu"} />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleSaveProfile} disabled={isSaving || isLoading} startIcon={<Save className="h-4 w-4" />}>
                  {isSaving ? "Đang lưu..." : "Lưu hồ sơ"}
                </Button>
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Đổi mật khẩu</p>
                  <p className="text-xs text-slate-500">Bảo vệ tài khoản nội bộ với mật khẩu mạnh.</p>
                </div>
              </div>
              <div className="grid gap-3">
                <label className="space-y-1 text-sm text-slate-700">
                  <span className="font-medium">Mật khẩu cũ</span>
                  <input
                    type="password"
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, oldPassword: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>
                <label className="space-y-1 text-sm text-slate-700">
                  <span className="font-medium">Mật khẩu mới</span>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleChangePassword} disabled={isChangingPass} startIcon={<Shield className="h-4 w-4" />}>
                  {isChangingPass ? "Đang đổi..." : "Đổi mật khẩu"}
                </Button>
              </div>
              <p className="text-xs text-amber-600">Lưu ý: Endpoint đổi mật khẩu admin cần được BE hỗ trợ tại /v1/auth/admin/change-password.</p>
            </div>
          </div>
        )}
      </ComponentCard>
    </div>
  )
}

export default AdminProfilePanel

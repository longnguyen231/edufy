"use client"

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { CalendarDays, Eye, EyeOff, Lock, Mail, Phone, User, XCircle } from "lucide-react"
import { cn } from "@/src/lib/utils"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import authService from "@/src/service/auth"
import { extractServerMessage } from "@/src/util/error"
import type { RegisterPayload } from "@/src/type/auth"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"

const messageStyles = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^(?:\+84|0)(?:3|5|7|8|9)\d{8}$/
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/
const NAME_REGEX = /^[\p{L}'’\-\s]+$/u

const normalizeVietnamPhone = (raw: string) => {
  const compact = (raw ?? "").replace(/\s+/g, "").trim()
  if (!compact) {
    return compact
  }
  if (compact.startsWith("+84")) {
    return compact
  }
  if (compact.startsWith("0")) {
    return `+84${compact.slice(1)}`
  }
  return compact
}

const isValidDate = (value: string) => {
  if (!value) return false
  const parsed = new Date(value)
  return !Number.isNaN(parsed.getTime())
}

const isValidStudentAge = (isoDate: string) => {
  if (!isValidDate(isoDate)) {
    return false
  }
  const dob = new Date(isoDate)
  const today = new Date()
  let age = today.getFullYear() - dob.getFullYear()
  const hasHadBirthdayThisYear =
    today.getMonth() > dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate())
  if (!hasHadBirthdayThisYear) {
    age -= 1
  }
  return age >= 6 && age <= 18
}

const isValidTutorAge = (isoDate: string) => {
  if (!isValidDate(isoDate)) {
    return false
  }
  const dob = new Date(isoDate)
  const today = new Date()
  let age = today.getFullYear() - dob.getFullYear()
  const hasHadBirthdayThisYear =
    today.getMonth() > dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate())
  if (!hasHadBirthdayThisYear) {
    age -= 1
  }
  return age >= 18
}

const toInstantISOString = (dateInput: string) => {
  const base = dateInput.includes("T") ? dateInput : `${dateInput}T00:00:00Z`
  const parsed = new Date(base)
  return Number.isNaN(parsed.getTime()) ? dateInput : parsed.toISOString()
}

const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return dateString

    const day = String(date.getDate()).padStart(2, "0")
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const year = date.getFullYear()
    return `${month}/${day}/${year}`
  } catch {
    return dateString
  }
}

export type RegisterFormValues = {
  email: string
  password: string
  confirmPassword: string
  lastName: string | null
  firstName: string | null
  phone: string | null
  dateOfBirth: string | null
}

export type RegisterRole = "student" | "tutor"

type RegisterField = keyof RegisterFormValues

type RegisterErrors = Partial<Record<RegisterField, string>>

type ValidationResult = {
  errors: RegisterErrors
  sanitizedValues: RegisterFormValues
}

const REGISTER_FIELDS: RegisterField[] = [
  "email",
  "password",
  "confirmPassword",
  "lastName",
  "firstName",
  "phone",
  "dateOfBirth",
]

const createInitialValues = (): RegisterFormValues => ({
  email: "",
  password: "",
  confirmPassword: "",
  lastName: "",
  firstName: "",
  phone: "",
  dateOfBirth: "",
})

const createBooleanMap = (initial: boolean): Record<RegisterField, boolean> =>
  REGISTER_FIELDS.reduce((acc, field) => {
    acc[field] = initial
    return acc
  }, {} as Record<RegisterField, boolean>)

const validateRegisterForm = (
  values: RegisterFormValues,
  role: RegisterRole,
  skipFieldsWithInitialValues?: boolean,
): ValidationResult => {
  const errors: RegisterErrors = {}

  const sanitizedEmail = (values.email ?? "").trim()
  const sanitizedLastName = (values.lastName ?? "").trim()
  const sanitizedFirstName = (values.firstName ?? "").trim()
  const rawPhoneInput = values.phone ?? ""
  const compactPhone = rawPhoneInput.replace(/\s+/g, "").trim()
  const normalizedPhone = normalizeVietnamPhone(rawPhoneInput)
  const sanitizedDate = values.dateOfBirth ?? ""
  const password = values.password ?? ""
  const confirmPassword = values.confirmPassword ?? ""

  // Nếu skip và field đã có giá trị ban đầu thì không validate
  if (!skipFieldsWithInitialValues || !sanitizedEmail) {
    if (!sanitizedEmail) {
      errors.email = "Vui lòng nhập email"
    } else if (!EMAIL_REGEX.test(sanitizedEmail)) {
      errors.email = "Email không hợp lệ"
    }
  }

  if (!password) {
    errors.password = "Vui lòng nhập mật khẩu"
  } else if (!PASSWORD_REGEX.test(password)) {
    errors.password = "Mật khẩu phải có tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt"
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Vui lòng xác nhận mật khẩu"
  } else if (confirmPassword !== password) {
    errors.confirmPassword = "Mật khẩu và xác nhận không khớp"
  }

  if (!skipFieldsWithInitialValues || !sanitizedLastName) {
    if (!sanitizedLastName) {
      errors.lastName = "Vui lòng nhập họ"
    } else if (sanitizedLastName.length > 100) {
      errors.lastName = "Tối đa 100 ký tự"
    } else if (!NAME_REGEX.test(sanitizedLastName)) {
      errors.lastName = "Họ không được chứa số hoặc ký tự đặc biệt"
    }
  }

  if (!skipFieldsWithInitialValues || !sanitizedFirstName) {
    if (!sanitizedFirstName) {
      errors.firstName = "Vui lòng nhập tên"
    } else if (sanitizedFirstName.length > 100) {
      errors.firstName = "Tối đa 100 ký tự"
    } else if (!NAME_REGEX.test(sanitizedFirstName)) {
      errors.firstName = "Tên không được chứa số hoặc ký tự đặc biệt"
    }
  }

  if (!skipFieldsWithInitialValues || !compactPhone) {
    if (!compactPhone) {
      errors.phone = "Vui lòng nhập số điện thoại"
    } else if (!PHONE_REGEX.test(normalizedPhone)) {
      errors.phone = "Số điện thoại Việt Nam không hợp lệ"
    }
  }

  if (!skipFieldsWithInitialValues || !sanitizedDate) {
    if (!sanitizedDate) {
      errors.dateOfBirth = "Vui lòng chọn ngày sinh"
    } else if (!isValidDate(sanitizedDate)) {
      errors.dateOfBirth = "Ngày sinh không hợp lệ"
    } else if (role === "student" ? !isValidStudentAge(sanitizedDate) : !isValidTutorAge(sanitizedDate)) {
      errors.dateOfBirth =
        role === "student"
          ? "Độ tuổi phù hợp là học sinh lớp 1–12 (6–18 tuổi)"
          : "Gia sư phải từ 18 tuổi trở lên"
    }
  }

  return {
    errors,
    sanitizedValues: {
      email: sanitizedEmail,
      password,
      confirmPassword,
      lastName: sanitizedLastName,
      firstName: sanitizedFirstName,
      phone: rawPhoneInput.trim(),
      dateOfBirth: sanitizedDate,
    },
  }
}

const buildPayload = (values: RegisterFormValues): RegisterPayload => ({
  email: values.email.trim().toLowerCase(),
  password: values.password,
  firstName: values.firstName ? values.firstName.trim() : "",
  lastName: values.lastName ? values.lastName.trim() : "",
  phone: normalizeVietnamPhone(values.phone ?? ""),
  dateOfBirth: toInstantISOString(values.dateOfBirth ?? ""),
})

type RegisterFormProps = {
  role: RegisterRole
  initialValues?: Partial<RegisterFormValues>
}

export const RegisterForm = ({ role, initialValues }: RegisterFormProps) => {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [values, setValues] = useState<RegisterFormValues>(() => ({
    ...createInitialValues(),
    ...initialValues,
  }))
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [touched, setTouched] = useState<Record<RegisterField, boolean>>(() => createBooleanMap(false))
  const [dirty, setDirty] = useState<Record<RegisterField, boolean>>(() => createBooleanMap(false))
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [submitStatus, setSubmitStatus] = useState<"idle" | "pending" | "success" | "error">("idle")

  const interactiveInputClass = useMemo(
    () => "hover:border-orange-400 focus-visible:border-orange-500 focus-visible:ring-orange-200",
    [],
  )

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  const hasInitialData = useMemo(() => {
    return Boolean(
      initialValues?.email || initialValues?.firstName || initialValues?.lastName || initialValues?.phone || initialValues?.dateOfBirth
    )
  }, [initialValues])

  const isTutorWithData = role === "tutor" && hasInitialData

  const sanitizeLiveValue = (field: RegisterField, value: string) => {
    if (field === "email") {
      return value.replace(/\s+/g, "")
    }
    if (field === "phone") {
      return value.replace(/\s+/g, "")
    }
    return value
  }

  const handleFieldChange = (field: RegisterField) => (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = sanitizeLiveValue(field, event.target.value)
    setValues((prev) => {
      const next = { ...prev, [field]: nextValue }
      const validation = validateRegisterForm(next, role, isTutorWithData)
      setErrors(validation.errors)
      return next
    })
    setDirty((prev) => ({ ...prev, [field]: true }))
  }

  const handleFieldBlur = (field: RegisterField) => (_event: FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const getFieldError = (field: RegisterField) => {
    const message = errors[field]
    if (!message) {
      return null
    }
    const hasInteracted = Boolean(isSubmitted || touched[field] || dirty[field])
    return hasInteracted ? message : null
  }

  const handleSubmitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitted(true)

    const validation = validateRegisterForm(values, role, isTutorWithData)
    setErrors(validation.errors)
    if (Object.keys(validation.errors).length > 0) {
      return
    }
    const normalizedEmail = validation.sanitizedValues.email.trim().toLowerCase()
    const payload = buildPayload(validation.sanitizedValues)
    console.log("PASSWORD: ", payload.password)
    try {
      setSubmitStatus("pending")
      setServerError(null)
      if (role === "tutor") {
        await authService.registerTutor(payload)
        redirectTimeoutRef.current = setTimeout(() => {
          getKeycloakLoginUrl()
        }, 1500)
      } else {
        await authService.registerUser(payload)
        setSubmitStatus("success")
        router.replace(`/register/otp?email=${encodeURIComponent(normalizedEmail)}&role=${role}`)
      }
    } catch (error) {
      setSubmitStatus("error")
      setServerError(extractServerMessage(error))
    }
  }

  const handleReset = () => {
    setValues(createInitialValues())
    setErrors({})
    setTouched(createBooleanMap(false))
    setDirty(createBooleanMap(false))
    setIsSubmitted(false)
    setServerError(null)
    setSubmitStatus("idle")
  }

  const lastNameError = getFieldError("lastName")
  const firstNameError = getFieldError("firstName")
  const emailError = getFieldError("email")
  const passwordError = getFieldError("password")
  const confirmPasswordError = getFieldError("confirmPassword")
  const phoneError = getFieldError("phone")
  const dateOfBirthError = getFieldError("dateOfBirth")

  const submitInProgress = submitStatus === "pending"

  return (
    <>
      <form onSubmit={handleSubmitForm} noValidate className="space-y-6">
        {isTutorWithData && (
          <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4 text-sm text-slate-700">
            <p className="font-medium text-orange-900 mb-2">Thông tin từ CV của bạn:</p>
            <div className="space-y-1">
              {values.email && <p><span className="font-medium">Email:</span> {values.email}</p>}
              {values.firstName && values.lastName && (
                <p><span className="font-medium">Họ tên:</span> {values.lastName} {values.firstName}</p>
              )}
              {values.phone && <p><span className="font-medium">Số điện thoại:</span> {values.phone}</p>}
              {values.dateOfBirth && (
                <p><span className="font-medium">Ngày sinh:</span> {formatDateForDisplay(values.dateOfBirth)}</p>
              )}
            </div>
            <p className="text-xs text-orange-700 mt-2">Vui lòng tạo mật khẩu để hoàn tất đăng ký tài khoản.</p>
          </div>
        )}

        {!isTutorWithData && (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lastName">Họ</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="lastName"
                    name="lastName"
                    type="text"
                    placeholder="Nguyễn"
                    className={`pl-10 ${interactiveInputClass}`}
                    autoComplete="family-name"
                    aria-invalid={Boolean(lastNameError)}
                    value={values.lastName ?? ""}
                    onChange={handleFieldChange("lastName")}
                    onBlur={handleFieldBlur("lastName")}
                  />
                </div>
                {lastNameError && <p className="text-sm text-destructive">{lastNameError}</p>}
                <p className="text-xs text-muted-foreground">Chỉ dùng chữ cái, dấu cách, dấu nháy và dấu gạch nối.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="firstName">Tên</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="firstName"
                    name="firstName"
                    type="text"
                    placeholder="An"
                    className={`pl-10 ${interactiveInputClass}`}
                    autoComplete="given-name"
                    aria-invalid={Boolean(firstNameError)}
                    value={values.firstName ?? ""}
                    onChange={handleFieldChange("firstName")}
                    onBlur={handleFieldBlur("firstName")}
                  />
                </div>
                {firstNameError && <p className="text-sm text-destructive">{firstNameError}</p>}
                <p className="text-xs text-muted-foreground">Chỉ dùng chữ cái, dấu cách, dấu nháy và dấu gạch nối.</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="hocvien@example.com"
                  className={`pl-10 ${interactiveInputClass}`}
                  autoComplete="email"
                  aria-invalid={Boolean(emailError)}
                  value={values.email}
                  onChange={handleFieldChange("email")}
                  onBlur={handleFieldBlur("email")}
                />
              </div>
              {emailError && <p className="text-sm text-destructive">{emailError}</p>}
            </div>
          </>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Nhập mật khẩu mạnh"
                className={`pl-10 pr-10 ${interactiveInputClass}`}
                autoComplete="new-password"
                aria-invalid={Boolean(passwordError)}
                value={values.password}
                onChange={handleFieldChange("password")}
                onBlur={handleFieldBlur("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
            </p>
            {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Nhập lại mật khẩu"
                className={`pl-10 pr-10 ${interactiveInputClass}`}
                autoComplete="new-password"
                aria-invalid={Boolean(confirmPasswordError)}
                value={values.confirmPassword}
                onChange={handleFieldChange("confirmPassword")}
                onBlur={handleFieldBlur("confirmPassword")}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showConfirmPassword ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {confirmPasswordError && <p className="text-sm text-destructive">{confirmPasswordError}</p>}
          </div>
        </div>

        {!isTutorWithData && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+84912345678"
                  className={`pl-10 ${interactiveInputClass}`}
                  autoComplete="tel"
                  aria-invalid={Boolean(phoneError)}
                  value={values.phone ?? ""}
                  onChange={handleFieldChange("phone")}
                  onBlur={handleFieldBlur("phone")}
                />
              </div>
              {phoneError && <p className="text-sm text-destructive">{phoneError}</p>}
              <p className="text-xs text-muted-foreground">Hỗ trợ số Việt Nam, chấp nhận +84 hoặc 0 ở đầu.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Ngày sinh</Label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  className={`pl-10 ${interactiveInputClass}`}
                  max={new Date().toISOString().split("T")[0]}
                  aria-invalid={Boolean(dateOfBirthError)}
                  value={values.dateOfBirth ?? ""}
                  onChange={handleFieldChange("dateOfBirth")}
                  onBlur={handleFieldBlur("dateOfBirth")}
                />
              </div>
              {dateOfBirthError && <p className="text-sm text-destructive">{dateOfBirthError}</p>}
              <p className="text-xs text-muted-foreground">
                {role === "student"
                  ? "Độ tuổi phù hợp từ lớp 1 đến lớp 12 (6–18 tuổi)."
                  : "Gia sư cần đủ 18 tuổi trở lên khi đăng ký."}
              </p>
            </div>
          </div>
        )}

        {serverError && (
          <div className={`${messageStyles} bg-destructive/10 text-destructive`} role="alert">
            <XCircle className="h-4 w-4" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="submit"
            className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            disabled={submitInProgress}
          >
            {submitInProgress ? "Đang xử lý..." : role === "student" ? "Đăng ký học viên" : "Đăng ký gia sư"}
          </Button>
          <button
            type="button"
            onClick={handleReset}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Làm mới biểu mẫu
          </button>
        </div>
      </form>
    </>
  )
}

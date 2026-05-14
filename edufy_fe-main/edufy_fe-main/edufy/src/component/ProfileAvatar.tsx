import { useMemo } from "react"
import Image from "next/image"

import { cn } from "@/src/lib/utils"

type ProfileAvatarProps = {
  name?: string | null
  src?: string | null
  className?: string
  fallbackClassName?: string
  imageClassName?: string
  sizes?: string
  priority?: boolean
  alt?: string
}

const buildInitialsFromName = (displayName: string) => {
  const parts = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase())
    .filter(Boolean)

  if (parts.length === 0) {
    return "E"
  }
  return parts.slice(0, 2).join("")
}

const normalizeAvatarSrc = (value?: string | null) => {
  if (typeof value !== "string") {
    return ""
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : ""
}

export const ProfileAvatar = ({
  name,
  src,
  className,
  fallbackClassName,
  imageClassName,
  sizes = "100px",
  priority = false,
  alt,
}: ProfileAvatarProps) => {
  const displayName = name?.trim() || "Thành viên Edufy"
  const initials = useMemo(() => buildInitialsFromName(displayName), [displayName])
  const resolvedSrc = normalizeAvatarSrc(src)
  const hasImage = resolvedSrc.length > 0
  const resolvedAlt = alt || `Ảnh đại diện ${displayName}`

  return (
    <span
      className={cn(
        "relative inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-100 via-orange-200 to-orange-300 text-sm font-semibold uppercase text-primary",
        className,
      )}
    >
      {hasImage ? (
        <Image
          src={resolvedSrc}
          alt={resolvedAlt}
          fill
          sizes={sizes}
          priority={priority}
          className={cn("object-cover", imageClassName)}
        />
      ) : (
        <span className={cn("flex h-full w-full items-center justify-center", fallbackClassName)}>
          {initials}
        </span>
      )}
    </span>
  )
}

export default ProfileAvatar

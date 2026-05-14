"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type UIEvent,
} from "react"
import Image from "next/image"
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
  FileText,
  Loader2,
  Music2,
  Paperclip,
  PenSquare,
  Send,
  Undo2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { useChat } from "@/src/hook/useChat"
import { useAuth } from "@/src/hook/useAuth"
import { cn } from "@/src/lib/utils"
import { ChatMessage } from "@/src/type/message"
import storageService from "@/src/service/storage"

type AttachmentKind = "image" | "video" | "audio" | "document"

type ChatAttachment = {
  file: File
  preview: string | null
  progress: number
  kind: AttachmentKind
}

type MessageMenuConfig = {
  id: string
  horizontal: "left" | "right"
  vertical: "above" | "below"
  anchorTop: number
  offsetLeft: number
}

const MAX_ATTACHMENTS = 5
const MAX_MESSAGE_LENGTH = 500
const TOP_LOAD_THRESHOLD = 60
const BOTTOM_STICKY_THRESHOLD = 48
const MESSAGE_INPUT_MAX_HEIGHT = 200
const SUPPORTED_FILE_MESSAGE =
  "Định dạng hỗ trợ: ảnh (JPG/PNG/GIF), video (MP4/MOV/AVI), âm thanh (AAC/M4A/WAV) và tài liệu (PDF/DOC/XLS/PPT/TXT)."
const TEXT_LIMIT_ERROR = "Tin nhắn tối đa 500 ký tự"
const ATTACHMENT_LIMIT_ERROR = "Chỉ được gửi tối đa 5 file đính kèm"

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"]
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".avi", ".mkv", ".webm"]
const AUDIO_EXTENSIONS = [".aac", ".m4a", ".wav", ".mp3"]
const DOCUMENT_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt"]
const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
]

const normalizeFileExtension = (value: string): string => {
  if (!value) {
    return ""
  }
  const sanitized = value.split("?")[0]?.split("#")[0] ?? value
  const lower = sanitized.trim().toLowerCase()
  if (!lower.includes(".")) {
    return ""
  }
  const [, ext] = /\.([a-z0-9]+)$/i.exec(lower) ?? []
  return ext ? `.${ext}` : ""
}

const extractFileNameFromUrl = (value: string): string => {
  try {
    const parsed = new URL(value)
    const segments = parsed.pathname.split("/").filter(Boolean)
    return segments.length > 0 ? decodeURIComponent(segments[segments.length - 1]) : ""
  } catch (error) {
    const cleaned = value.split("?")[0]?.split("#")[0] ?? value
    const parts = cleaned.split("/").filter(Boolean)
    return parts.length > 0 ? decodeURIComponent(parts[parts.length - 1]) : ""
  }
}

const detectAttachmentKindFromFile = (file: File): AttachmentKind | null => {
  const mime = file.type?.toLowerCase() ?? ""
  if (mime.startsWith("image/")) {
    return "image"
  }
  if (mime.startsWith("video/")) {
    return "video"
  }
  if (mime.startsWith("audio/")) {
    return "audio"
  }
  if (DOCUMENT_MIME_TYPES.includes(mime)) {
    return "document"
  }
  const extension = normalizeFileExtension(file.name)
  if (!extension) {
    return null
  }
  if (IMAGE_EXTENSIONS.includes(extension)) {
    return "image"
  }
  if (VIDEO_EXTENSIONS.includes(extension)) {
    return "video"
  }
  if (AUDIO_EXTENSIONS.includes(extension)) {
    return "audio"
  }
  if (DOCUMENT_EXTENSIONS.includes(extension)) {
    return "document"
  }
  return null
}

type RemoteAttachmentKind = AttachmentKind | "other"

const detectAttachmentKindFromUrl = (value: string): RemoteAttachmentKind => {
  const filename = extractFileNameFromUrl(value)
  const extension = normalizeFileExtension(filename)
  if (IMAGE_EXTENSIONS.includes(extension)) {
    return "image"
  }
  if (VIDEO_EXTENSIONS.includes(extension)) {
    return "video"
  }
  if (AUDIO_EXTENSIONS.includes(extension)) {
    return "audio"
  }
  if (DOCUMENT_EXTENSIONS.includes(extension)) {
    return "document"
  }
  return "other"
}

const categorizeAttachmentUrls = (urls: string[]) => {
  return urls.reduce(
    (acc, url) => {
      const kind = detectAttachmentKindFromUrl(url)
      if (kind === "image") {
        acc.images.push(url)
      } else if (kind === "video") {
        acc.videos.push(url)
      } else if (kind === "audio") {
        acc.audios.push(url)
      } else if (kind === "document") {
        acc.documents.push(url)
      } else {
        acc.others.push(url)
      }
      return acc
    },
    { images: [] as string[], videos: [] as string[], audios: [] as string[], documents: [] as string[], others: [] as string[] },
  )
}

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return ""
  }
  const units = ["B", "KB", "MB", "GB"]
  let index = 0
  let size = bytes
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index += 1
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

const buildAttachmentBubbleClass = (isSelf: boolean) =>
  cn(
    "w-full max-w-[360px] overflow-hidden rounded-3xl border shadow-sm",
    isSelf ? "border-orange-200/80 bg-orange-50/80" : "border-slate-200/80 bg-white",
  )

const buildFallbackInitials = (displayName?: string | null) => {
  if (!displayName) {
    return "E"
  }
  const letters = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase())
    .filter(Boolean)
  if (letters.length === 0) {
    return "E"
  }
  return letters.slice(0, 2).join("")
}

const normalizeUsername = (value: string) => value.trim().toLowerCase()

const sanitizeAttachments = (urls?: string[]) => {
  if (!Array.isArray(urls)) {
    return []
  }
  return urls
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter((url) => url.length > 0)
}

const normalizeMessageDraft = (value: string) => value.replace(/\r\n/g, "\n").replace(/\r/g, "\n")

const ChatFloatingPanel = () => {
  const {
    activeConversation,
    isMessengerOpen,
    closeConversation,
    sendMessage,
    markConversationAsRead,
    loadConversationHistory,
    recallMessage,
    editMessage,
    chatErrors,
    dismissChatError,
    clearChatErrors,
  } = useChat()
  const { user } = useAuth()

  const [inputValue, setInputValue] = useState("")
  const [attachments, setAttachments] = useState<ChatAttachment[]>([])
  const [composerError, setComposerError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [lightbox, setLightbox] = useState<{ items: string[]; index: number } | null>(null)
  const [recallingMessageId, setRecallingMessageId] = useState<string | null>(null)
  const [openMessageMenu, setOpenMessageMenu] = useState<MessageMenuConfig | null>(null)
  const [editingMessage, setEditingMessage] = useState<{ id: string; value: string } | null>(null)
  const [savingEditMessageId, setSavingEditMessageId] = useState<string | null>(null)
  const clearComposerError = useCallback(() => {
    setComposerError(null)
  }, [])

  const messagesContainerRef = useRef<HTMLDivElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null)
  const lastMessageCountRef = useRef(0)
  const lastPartnerRef = useRef<string | null>(null)
  const historyRequestedRef = useRef<Set<string>>(new Set())
  const isUserAtBottomRef = useRef(true)
  const pendingHistoryScrollRef = useRef<{ height: number; top: number } | null>(null)
  const lastScrollTopRef = useRef(0)

  const partner = activeConversation?.partner

  const displayName = useMemo(() => partner?.displayName || partner?.username || "", [partner?.displayName, partner?.username])
  const avatar = useMemo(() => partner?.avatar || undefined, [partner?.avatar])
  const initials = useMemo(() => buildFallbackInitials(displayName), [displayName])

  const messages = useMemo(() => activeConversation?.messages ?? [], [activeConversation?.messages])
  const isInitialLoading = useMemo(
    () => Boolean(activeConversation?.isHistoryLoading && messages.length === 0),
    [activeConversation?.isHistoryLoading, messages.length],
  )
  const isLoadingMore = useMemo(
    () => Boolean(activeConversation?.isHistoryLoading && messages.length > 0),
    [activeConversation?.isHistoryLoading, messages.length],
  )
  const editingOriginalContent = useMemo(() => {
    if (!editingMessage?.id) {
      return ""
    }
    const target = messages.find((item) => item.id === editingMessage.id)
    return target?.text?.trim() ?? ""
  }, [editingMessage?.id, messages])

  const updateScrollPositionFlags = useCallback((element: HTMLDivElement) => {
    const distanceToBottom = element.scrollHeight - element.clientHeight - element.scrollTop
    isUserAtBottomRef.current = distanceToBottom <= BOTTOM_STICKY_THRESHOLD
  }, [])

  const restoreHistoryScroll = useCallback(() => {
    const snapshot = pendingHistoryScrollRef.current
    const container = messagesContainerRef.current
    if (!snapshot || !container) {
      return
    }

    requestAnimationFrame(() => {
      const newHeight = container.scrollHeight
      const restoredTop = newHeight - snapshot.height + snapshot.top
      container.scrollTop = restoredTop
      updateScrollPositionFlags(container)
      lastScrollTopRef.current = restoredTop
      pendingHistoryScrollRef.current = null
    })
  }, [updateScrollPositionFlags])

  const handleScroll = useCallback(
    async (event: UIEvent<HTMLDivElement>) => {
      const container = event.currentTarget
      const previousTop = lastScrollTopRef.current
      updateScrollPositionFlags(container)

      const currentTop = container.scrollTop
      const isScrollingUp = currentTop <= previousTop

      if (currentTop > TOP_LOAD_THRESHOLD) {
        lastScrollTopRef.current = currentTop
        return
      }

      const peerUsername = partner?.username
      const canLoadMore =
        peerUsername && activeConversation?.hasMoreHistory && !activeConversation?.isHistoryLoading

      if (!canLoadMore || !isScrollingUp || pendingHistoryScrollRef.current) {
        lastScrollTopRef.current = currentTop
        return
      }

      pendingHistoryScrollRef.current = {
        height: container.scrollHeight,
        top: currentTop,
      }
      try {
        await loadConversationHistory(peerUsername)
      } catch (error) {
        const description =
          error instanceof Error ? error.message : "Không thể tải thêm tin nhắn. Vui lòng thử lại."
        toast.error("Không thể tải thêm tin nhắn", { description })
        pendingHistoryScrollRef.current = null
      } finally {
        restoreHistoryScroll()
      }
      lastScrollTopRef.current = container.scrollTop
    },
    [
      activeConversation?.hasMoreHistory,
      activeConversation?.isHistoryLoading,
      loadConversationHistory,
      partner?.username,
      restoreHistoryScroll,
      updateScrollPositionFlags,
    ],
  )

  useEffect(() => {
    if (!isMessengerOpen || !activeConversation) {
      lastMessageCountRef.current = 0
      lastPartnerRef.current = null
      isUserAtBottomRef.current = true
      return
    }

    const partnerUsername = partner?.username ?? null
    const previousPartner = lastPartnerRef.current
    const messageCount = activeConversation.messages.length
    const previousCount = lastMessageCountRef.current

    const partnerChanged = Boolean(partnerUsername && partnerUsername !== previousPartner)
    const hasNewMessage = messageCount > previousCount && !activeConversation.isHistoryLoading
    const shouldAutoScroll = partnerChanged || (hasNewMessage && isUserAtBottomRef.current)

    if (shouldAutoScroll) {
      requestAnimationFrame(() => {
        const container = messagesContainerRef.current
        if (container) {
          container.scrollTop = container.scrollHeight
          lastScrollTopRef.current = container.scrollTop
          updateScrollPositionFlags(container)
          return
        }
        messagesEndRef.current?.scrollIntoView({ behavior: partnerChanged ? "auto" : "smooth" })
      })
    }

    lastPartnerRef.current = partnerUsername
    lastMessageCountRef.current = messageCount
  }, [activeConversation, isMessengerOpen, partner?.username, updateScrollPositionFlags])

  useEffect(() => {
    if (!isMessengerOpen || !partner?.username) {
      return
    }
    markConversationAsRead(partner.username)
  }, [isMessengerOpen, markConversationAsRead, partner?.username])

  useEffect(() => {
    if (!isMessengerOpen || !partner?.username || !activeConversation) {
      return
    }
    if (activeConversation.isHistoryLoading) {
      return
    }

    const normalized = partner.username.trim().toLowerCase()
    if (activeConversation.historyNextPage === 0 && !historyRequestedRef.current.has(normalized)) {
      historyRequestedRef.current.add(normalized)
      const shouldReset = activeConversation.messages.length === 0
      void loadConversationHistory(partner.username, { reset: shouldReset })
    }
  }, [
    activeConversation?.historyNextPage,
    activeConversation?.isHistoryLoading,
    activeConversation?.messages.length,
    isMessengerOpen,
    loadConversationHistory,
    partner?.username,
  ])

  useEffect(() => {
    if (isMessengerOpen) {
      return
    }
    historyRequestedRef.current.clear()
  }, [isMessengerOpen])

  useEffect(() => {
    if (!isMessengerOpen) {
      clearComposerError()
    }
  }, [clearComposerError, isMessengerOpen])

  useEffect(() => {
    setInputValue("")
    attachments.forEach((item) => {
      if (item.preview) {
        URL.revokeObjectURL(item.preview)
      }
    })
    setAttachments([])
    setOpenMessageMenu(null)
    setEditingMessage(null)
    setSavingEditMessageId(null)
    clearComposerError()
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
    lastScrollTopRef.current = messagesContainerRef.current?.scrollTop ?? 0
  }, [clearComposerError, partner?.username])

  useEffect(() => {
    if (!lightbox) {
      return
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        closeLightbox()
        return
      }
      if (event.key === "ArrowRight" && lightbox.items.length > 1) {
        event.preventDefault()
        stepLightbox(1)
        return
      }
      if (event.key === "ArrowLeft" && lightbox.items.length > 1) {
        event.preventDefault()
        stepLightbox(-1)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [lightbox])

  useEffect(() => {
    if (!editingMessage?.id) {
      return
    }
    const stillExists = messages.some((message) => message.id === editingMessage.id && !message.deleted)
    if (!stillExists) {
      setEditingMessage(null)
      setSavingEditMessageId(null)
      setInputValue("")
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }, [editingMessage?.id, messages])

  const closeMessageMenu = useCallback(() => {
    setOpenMessageMenu(null)
  }, [])

  const handleToggleMessageMenu = useCallback((event: MouseEvent<HTMLButtonElement>, menuId: string) => {
    const button = event.currentTarget
    setOpenMessageMenu((previous) => {
      if (previous?.id === menuId) {
        return null
      }

      if (typeof window === "undefined") {
        return { id: menuId, horizontal: "right", vertical: "above", anchorTop: 0, offsetLeft: 0 }
      }

      const wrapper = button.closest("[data-message-wrapper]") as HTMLElement | null
      if (!wrapper) {
        return { id: menuId, horizontal: "right", vertical: "above", anchorTop: 0, offsetLeft: 0 }
      }

      const buttonRect = button.getBoundingClientRect()
      const wrapperRect = wrapper.getBoundingClientRect()
      const spaceAboveViewport = buttonRect.top
      const spaceBelowViewport = window.innerHeight - buttonRect.bottom
      const estimatedMenuHeight = 120
      const estimatedMenuWidth = 192
      const gap = 8
      const buttonTopInside = buttonRect.top - wrapperRect.top
      const buttonBottomInside = buttonTopInside + buttonRect.height
      const buttonLeftInside = buttonRect.left - wrapperRect.left
      const buttonRightInside = buttonLeftInside + buttonRect.width
      const spaceInsideLeft = buttonLeftInside
      const spaceInsideRight = wrapperRect.width - buttonRightInside

      let vertical: MessageMenuConfig["vertical"] = "above"
      const hasRoomAbove = spaceAboveViewport >= estimatedMenuHeight + gap
      const hasRoomBelow = spaceBelowViewport >= estimatedMenuHeight + gap
      if (!hasRoomAbove && hasRoomBelow) {
        vertical = "below"
      } else if (!hasRoomAbove && !hasRoomBelow) {
        vertical = spaceAboveViewport > spaceBelowViewport ? "above" : "below"
      }

      let anchorTop = vertical === "above" ? buttonTopInside - gap : buttonBottomInside + gap
      const minAnchorTop = gap
      const maxAnchorTop = Math.max(gap, wrapperRect.height - gap)
      anchorTop = Math.min(maxAnchorTop, Math.max(minAnchorTop, anchorTop))

      let horizontal: MessageMenuConfig["horizontal"] = "left"
      let offsetLeft = Math.max(0, buttonLeftInside - gap - estimatedMenuWidth)
      const canFitLeft = spaceInsideLeft >= estimatedMenuWidth + gap
      const canFitRight = spaceInsideRight >= estimatedMenuWidth + gap
      const maxOffsetLeft = Math.max(0, wrapperRect.width - estimatedMenuWidth)

      if (!canFitLeft && canFitRight) {
        horizontal = "right"
        offsetLeft = Math.min(maxOffsetLeft, Math.max(0, buttonRightInside + gap))
      } else if (canFitLeft) {
        horizontal = "left"
        offsetLeft = Math.max(0, buttonLeftInside - gap - estimatedMenuWidth)
      } else if (canFitRight) {
        horizontal = "right"
        offsetLeft = Math.min(maxOffsetLeft, Math.max(0, buttonRightInside + gap))
      } else {
        horizontal = "right"
        offsetLeft = Math.min(maxOffsetLeft, Math.max(0, buttonLeftInside + gap))
      }

      return { id: menuId, horizontal, vertical, anchorTop, offsetLeft }
    })
  }, [])

  const handleRecallMessage = useCallback(
    async (message: ChatMessage) => {
      const peerUsername = activeConversation?.partner.username
      if (!peerUsername) {
        toast.error("Không xác định được người nhận để thu hồi tin nhắn.")
        return
      }

      if (!message.id) {
        toast.info("Tin nhắn đang được đồng bộ. Vui lòng thử lại sau giây lát.")
        return
      }

      try {
        setRecallingMessageId(message.id)
        closeMessageMenu()
        await recallMessage(peerUsername, message.id)
      } catch (error) {
        const description =
          error instanceof Error ? error.message : "Không thể thu hồi tin nhắn. Vui lòng thử lại."
        toast.error("Thu hồi tin nhắn thất bại", { description })
      } finally {
        setRecallingMessageId(null)
      }
    },
    [activeConversation?.partner.username, closeMessageMenu, recallMessage],
  )

  const handleStartEditingMessage = useCallback(
    (message: ChatMessage) => {
      if (!message.id) {
        toast.info("Tin nhắn đang được đồng bộ. Vui lòng thử lại sau giây lát.")
        return
      }
      if (!message.text || message.text.trim().length === 0) {
        toast.info("Tin nhắn này không có nội dung để chỉnh sửa.")
        return
      }
      const normalized = normalizeMessageDraft(message.text ?? "")
      closeMessageMenu()
      setEditingMessage({ id: message.id, value: normalized })
      setInputValue(normalized)
      setAttachments((previous) => {
        previous.forEach((item) => {
          if (item.preview) {
            URL.revokeObjectURL(item.preview)
          }
        })
        return []
      })
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      requestAnimationFrame(() => {
        if (messageInputRef.current) {
          messageInputRef.current.focus()
          const length = message.text!.length
          messageInputRef.current.setSelectionRange(length, length)
        }
      })
    },
    [closeMessageMenu],
  )

  const handleCancelEditing = useCallback(() => {
    setEditingMessage(null)
    setSavingEditMessageId(null)
    setInputValue("")
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  const handleSubmitEditMessage = useCallback(async () => {
    if (!editingMessage?.id) {
      return
    }
    const peerUsername = partner?.username
    if (!peerUsername) {
      toast.error("Không xác định được người nhận để chỉnh sửa tin nhắn.")
      return
    }
    const targetMessage = messages.find((item) => item.id === editingMessage.id)
    if (!targetMessage || !targetMessage.id) {
      toast.error("Tin nhắn này không còn tồn tại hoặc chưa được đồng bộ.")
      handleCancelEditing()
      return
    }
    const normalizedNextContent = normalizeMessageDraft(editingMessage.value)
    if (normalizedNextContent.trim().length === 0) {
      toast.info("Vui lòng nhập nội dung mới trước khi lưu.")
      return
    }
    if (normalizedNextContent.length > MAX_MESSAGE_LENGTH) {
      setComposerError(TEXT_LIMIT_ERROR)
      return
    }
    const originalContent = normalizeMessageDraft(targetMessage.text ?? "")
    if (normalizedNextContent === originalContent) {
      handleCancelEditing()
      return
    }

    try {
      setComposerError((previous) => (previous === TEXT_LIMIT_ERROR ? null : previous))
      setSavingEditMessageId(targetMessage.id)
      await editMessage(peerUsername, targetMessage.id, normalizedNextContent)
      handleCancelEditing()
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Không thể chỉnh sửa tin nhắn. Vui lòng thử lại."
      toast.error("Chỉnh sửa tin nhắn thất bại", { description })
    } finally {
      setSavingEditMessageId(null)
    }
  }, [editMessage, editingMessage, handleCancelEditing, messages, partner?.username])

  const handleTriggerAttachment = useCallback(() => {
    if (isSending || editingMessage) {
      return
    }
    if (attachments.length >= MAX_ATTACHMENTS) {
      setComposerError(ATTACHMENT_LIMIT_ERROR)
      return
    }
    fileInputRef.current?.click()
  }, [attachments.length, editingMessage, isSending])

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (isSending || editingMessage) {
        return
      }

      const files = Array.from(event.target.files ?? [])
      if (files.length === 0) {
        return
      }

      let acceptedCount = 0
      let rejectedCount = 0
      let limitedBySlots = false

      setAttachments((previous) => {
        const next = [...previous]
        let remainingSlots = Math.max(0, MAX_ATTACHMENTS - next.length)
        if (remainingSlots === 0) {
          limitedBySlots = true
          return next
        }

        for (const file of files) {
          if (remainingSlots <= 0) {
            limitedBySlots = true
            break
          }
          const kind = detectAttachmentKindFromFile(file)
          if (!kind) {
            rejectedCount += 1
            continue
          }
          const preview = kind === "document" ? null : URL.createObjectURL(file)
          next.push({ file, preview, progress: 0, kind })
          remainingSlots -= 1
          acceptedCount += 1
        }

        if (remainingSlots === 0 && files.length > acceptedCount + rejectedCount) {
          limitedBySlots = true
        }

        return next
      })

      if (rejectedCount > 0) {
        toast.error(`Một số tệp không được hỗ trợ. ${SUPPORTED_FILE_MESSAGE}`)
      }
      if (limitedBySlots) {
        setComposerError(ATTACHMENT_LIMIT_ERROR)
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    },
    [editingMessage, isSending],
  )

  const handleRemoveAttachment = useCallback(
    (index: number) => {
      if (isSending || editingMessage) {
        return
      }
      setAttachments((previous) => {
        const next = [...previous]
        const [removed] = next.splice(index, 1)
        if (removed?.preview) {
          URL.revokeObjectURL(removed.preview)
        }
        return next
      })

      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    },
    [editingMessage, isSending],
  )

  const uploadSingleAttachment = useCallback(
    async (attachment: ChatAttachment, index: number) => {
      const { file } = attachment
      const { fileUrl } = await storageService.uploadFileToS3(file, {
        directory: "chat-messages",
        onProgress: (percent) => {
          setAttachments((previous) => {
            const next = [...previous]
            if (next[index]) {
              next[index] = { ...next[index], progress: percent }
            }
            return next
          })
        },
      })

      setAttachments((previous) => {
        const next = [...previous]
        if (next[index]) {
          next[index] = { ...next[index], progress: 100 }
        }
        return next
      })

      return fileUrl
    },
    [],
  )

  const uploadAttachments = useCallback(async () => {
    if (attachments.length === 0) {
      return [] as string[]
    }

    const urls: string[] = []
    for (let index = 0; index < attachments.length; index += 1) {
      const attachment = attachments[index]
      const url = await uploadSingleAttachment(attachment, index)
      urls.push(url)
    }
    return urls
  }, [attachments, uploadSingleAttachment])

  const handleSendMessage = useCallback(async () => {
    if (editingMessage?.id) {
      toast.info("Bạn đang chỉnh sửa một tin nhắn. Hãy lưu hoặc huỷ trước khi gửi tin mới.")
      return
    }
    if (!partner?.username) {
      toast.error("Không tìm thấy người nhận tin nhắn.")
      return
    }

    const normalizedDraft = normalizeMessageDraft(inputValue)
    const hasContent = normalizedDraft.trim().length > 0 || attachments.length > 0
    if (!hasContent) {
      toast.info("Bạn chưa nhập nội dung hoặc chọn tệp để gửi.")
      return
    }
    if (normalizedDraft.length > MAX_MESSAGE_LENGTH) {
      setComposerError(TEXT_LIMIT_ERROR)
      return
    }
    if (attachments.length > MAX_ATTACHMENTS) {
      setComposerError(ATTACHMENT_LIMIT_ERROR)
      return
    }

    try {
      clearComposerError()
      setIsSending(true)
      const uploaded = await uploadAttachments()

      await sendMessage({
        to: partner.username,
        text: normalizedDraft.trim().length > 0 ? normalizedDraft : undefined,
        attachments: uploaded,
        partner,
      })

      attachments.forEach((item) => {
        if (item.preview) {
          URL.revokeObjectURL(item.preview)
        }
      })
      setAttachments([])
      setInputValue("")
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      if (messageInputRef.current) {
        messageInputRef.current.style.height = "auto"
        messageInputRef.current.style.overflowY = "hidden"
      }
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Không thể gửi tin nhắn. Vui lòng thử lại."
      toast.error("Gửi tin nhắn thất bại", { description })
    } finally {
      setIsSending(false)
    }
  }, [attachments, clearComposerError, editingMessage?.id, inputValue, partner, sendMessage, uploadAttachments])

  const handleComposerChange = useCallback((value: string) => {
    setInputValue(value)
    setEditingMessage((previous) => {
      if (!previous) {
        return previous
      }
      return { ...previous, value }
    })
    const normalized = normalizeMessageDraft(value)
    setComposerError((previous) => {
      if (normalized.length > MAX_MESSAGE_LENGTH) {
        return TEXT_LIMIT_ERROR
      }
      return previous === TEXT_LIMIT_ERROR ? null : previous
    })
  }, [])

  const adjustMessageInputHeight = useCallback((element?: HTMLTextAreaElement | null) => {
    const target = element ?? messageInputRef.current
    if (!target) {
      return
    }
    target.style.height = "auto"
    const nextHeight = Math.min(target.scrollHeight, MESSAGE_INPUT_MAX_HEIGHT)
    target.style.height = `${nextHeight}px`
    target.style.overflowY = target.scrollHeight > MESSAGE_INPUT_MAX_HEIGHT ? "auto" : "hidden"
    target.style.overflowX = "hidden"
  }, [])

  useEffect(() => {
    adjustMessageInputHeight()
  }, [adjustMessageInputHeight, inputValue])

  useEffect(() => {
    setComposerError((previous) => {
      if (previous === ATTACHMENT_LIMIT_ERROR && attachments.length < MAX_ATTACHMENTS) {
        return null
      }
      return previous
    })
  }, [attachments.length])

  const handleInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault()
        if (editingMessage?.id) {
          void handleSubmitEditMessage()
          return
        }
        if (!isSending) {
          void handleSendMessage()
        }
      }
    },
    [editingMessage?.id, handleSendMessage, handleSubmitEditMessage, isSending],
  )

  const openLightbox = useCallback((urls: string[], startIndex: number) => {
    if (urls.length === 0) {
      return
    }
    setLightbox({ items: urls, index: startIndex })
  }, [])

  const closeLightbox = useCallback(() => {
    setLightbox(null)
  }, [])

  const stepLightbox = useCallback((offset: number) => {
    setLightbox((previous) => {
      if (!previous) {
        return previous
      }
      const total = previous.items.length
      const nextIndex = (previous.index + offset + total) % total
      return { ...previous, index: nextIndex }
    })
  }, [])
  const renderAttachmentGallery = useCallback(
    (urls: string[], isSelf: boolean) => {
      if (urls.length === 0) {
        return null
      }

      const totalCount = urls.length
      const MAX_VISIBLE = 4
      const visibleItems = urls.slice(0, MAX_VISIBLE)
      const overflowCount = totalCount - visibleItems.length
      const visibleCount = visibleItems.length

      const containerLayout = (() => {
        if (visibleCount === 1) {
          return "grid-cols-1 auto-rows-[240px]"
        }
        if (visibleCount === 2) {
          return "grid-cols-2 auto-rows-[190px]"
        }
        if (visibleCount === 3) {
          return "grid-cols-[1.45fr_1fr] grid-rows-2 auto-rows-[130px]"
        }
        return "grid-cols-2 auto-rows-[140px]"
      })()

      const resolveTilePlacement = (index: number) => {
        if (visibleCount === 3) {
          if (index === 0) {
            return "col-span-1 row-span-2"
          }
          if (index === 1) {
            return "col-start-2 row-start-1"
          }
          return "col-start-2 row-start-2"
        }
        return "col-span-1 row-span-1"
      }

      const tileOverlay = (index: number) => {
        if (overflowCount > 0 && index === visibleCount - 1) {
          return (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/70 text-2xl font-semibold text-white">
              +{overflowCount}
            </span>
          )
        }
        return null
      }

      const wrapperClass = buildAttachmentBubbleClass(isSelf)

      const paddingClass = visibleCount === 1 ? "p-0" : "p-1"

      return (
        <div className={cn(wrapperClass, "relative")} aria-label={`${totalCount} ảnh đính kèm`}>
          <span className="absolute right-2 top-2 z-10 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white">
            {totalCount} ảnh
          </span>
          <div
            className={cn(
              "grid",
              visibleCount === 1 ? "gap-0" : "gap-1",
              containerLayout,
              paddingClass,
            )}
          >
            {visibleItems.map((url, index) => (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => openLightbox(urls, index)}
                className={cn(
                  "group relative flex h-full w-full cursor-pointer overflow-hidden rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                  resolveTilePlacement(index),
                )}
              >
                <img
                  src={url}
                  alt={`Ảnh đính kèm ${index + 1}`}
                  className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
                />
                {tileOverlay(index)}
              </button>
            ))}
          </div>
        </div>
      )
    },
    [openLightbox],
  )

  const renderVideoAttachments = useCallback(
    (urls: string[], isSelf: boolean) => {
      if (urls.length === 0) {
        return null
      }
      const wrapperClass = buildAttachmentBubbleClass(isSelf)
      return (
        <div className={cn(wrapperClass, "space-y-3 p-3")} aria-label={`${urls.length} video đính kèm`}>
          {urls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="overflow-hidden rounded-2xl border border-slate-200/70 bg-black/5"
            >
              <video src={url} controls className="h-full w-full bg-black object-contain" preload="metadata">
                Trình duyệt không hỗ trợ phát video.
              </video>
            </div>
          ))}
        </div>
      )
    },
    [],
  )

  const renderAudioAttachments = useCallback(
    (urls: string[], isSelf: boolean) => {
      if (urls.length === 0) {
        return null
      }
      const wrapperClass = buildAttachmentBubbleClass(isSelf)
      return (
        <div className={cn(wrapperClass, "space-y-2 p-3")} aria-label={`${urls.length} tệp âm thanh`}>
          {urls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2"
            >
              <Music2 className="h-5 w-5 text-primary" />
              <audio controls src={url} className="w-full" preload="metadata">
                Trình duyệt không hỗ trợ phát âm thanh.
              </audio>
            </div>
          ))}
        </div>
      )
    },
    [],
  )

  const renderDocumentAttachments = useCallback(
    (urls: string[], isSelf: boolean) => {
      if (urls.length === 0) {
        return null
      }
      const wrapperClass = buildAttachmentBubbleClass(isSelf)
      return (
        <div className={cn(wrapperClass, "space-y-2 p-3")} aria-label={`${urls.length} tài liệu đính kèm`}>
          {urls.map((url, index) => {
            const fileName = extractFileNameFromUrl(url) || `Tài liệu ${index + 1}`
            return (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 px-3 py-2 text-left text-sm text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <FileText className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="line-clamp-1 font-semibold">{fileName}</p>
                  <p className="text-xs text-slate-500">Nhấp để tải xuống</p>
                </div>
              </a>
            )
          })}
        </div>
      )
    },
    [],
  )

  const renderGenericAttachments = useCallback(
    (urls: string[], isSelf: boolean) => {
      if (urls.length === 0) {
        return null
      }
      const wrapperClass = buildAttachmentBubbleClass(isSelf)
      return (
        <div className={cn(wrapperClass, "space-y-2 p-3")} aria-label={`${urls.length} tệp đính kèm`}>
          {urls.map((url, index) => {
            const fileName = extractFileNameFromUrl(url) || `Tệp đính kèm ${index + 1}`
            return (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <Paperclip className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="line-clamp-1 font-semibold">{fileName}</p>
                  <p className="text-xs text-slate-500">Nhấp để mở tệp</p>
                </div>
              </a>
            )
          })}
        </div>
      )
    },
    [],
  )

  const renderMessage = useCallback(
    (message: ChatMessage, index: number) => {
      const currentUsername = normalizeUsername(user?.username ?? "")
      const senderUsername = normalizeUsername(message.from)
      const isSelf = currentUsername.length > 0 && senderUsername === currentUsername
      const messageKey = message.id ?? `${message.from}-${message.timestamp ?? index}-${index}`
      const canRecall = isSelf && Boolean(message.id) && !message.deleted
      const attachmentsUrls = message.deleted ? [] : sanitizeAttachments(message.attachments)
      const attachmentGroups = attachmentsUrls.length > 0 ? categorizeAttachmentUrls(attachmentsUrls) : null
      const rawText = message.text ?? ""
      const trimmedText = rawText.trim()
      const hasText = !message.deleted && trimmedText.length > 0
      const canEdit = canRecall && hasText
      const bubbleWidthClass =
        attachmentsUrls.length > 0
          ? "max-w-full"
          : "max-w-full"


      const requiresAggressiveWrap =
        hasText && trimmedText.length > 24 && !/\s/.test(trimmedText)
      const textWrapStyle = requiresAggressiveWrap ? { overflowWrap: "anywhere" as const } : undefined

      const menuIsOpen = openMessageMenu?.id === messageKey

      const messageMetaLabel = menuIsOpen ? (
        <div
          className={cn(
            "text-[11px] font-semibold uppercase tracking-wide text-slate-400",
            isSelf ? "self-end text-right" : "self-start text-left",
          )}
        >
          Tùy chọn tin nhắn
        </div>
      ) : null

      const recallButton = canRecall ? (
        <div className="z-30 shrink-0 self-center">
          <button
            type="button"
            onClick={(event) => handleToggleMessageMenu(event, messageKey)}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full border border-orange-100 bg-white/90 text-orange-500 shadow-sm backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200",
              "cursor-pointer hover:bg-orange-50 hover:text-orange-600",
              recallingMessageId === message.id ? "cursor-wait opacity-60" : "",
            )}
            aria-label="Mở menu tuỳ chọn tin nhắn"
            title={message.id ? "Tuỳ chọn tin nhắn" : "Tin nhắn đang được đồng bộ"}
            disabled={!message.id || recallingMessageId === message.id}
          >
            {recallingMessageId === message.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <EllipsisVertical className="h-4 w-4" />
            )}
          </button>
          {menuIsOpen && openMessageMenu ? (
            <div
              className={cn(
                "absolute z-40 w-48 rounded-lg border border-slate-200/80 bg-white text-left text-sm text-slate-800 shadow-[0_12px_32px_rgba(15,23,42,0.18)]",
                "transform",
                openMessageMenu.vertical === "above" ? "-translate-y-full" : "",
              )}
              style={{ top: openMessageMenu.anchorTop, left: openMessageMenu.offsetLeft }}
              role="menu"
            >
              <div className="flex flex-col py-1">
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => handleStartEditingMessage(message)}
                  disabled={!canEdit}
                >
                  <PenSquare className="h-4 w-4 text-slate-500" />
                  Chỉnh sửa tin nhắn
                </button>
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => {
                    closeMessageMenu()
                    void handleRecallMessage(message)
                  }}
                  disabled={!message.id || recallingMessageId === message.id}
                >
                  <Undo2 className="h-4 w-4 text-slate-500" />
                  Thu hồi tin nhắn
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null

      let recallButtonRendered = false
      const renderRecallButton = () => {
        if (!recallButton || recallButtonRendered) {
          return null
        }
        recallButtonRendered = true
        return recallButton
      }

      let metaLabelRendered = false
      const renderMetaLabelOnce = () => {
        if (!messageMetaLabel || metaLabelRendered) {
          return null
        }
        metaLabelRendered = true
        return messageMetaLabel
      }

      const deletedNotice = (
        <div className={cn("flex", isSelf ? "self-end" : "self-start")}
          aria-label="Tin nhắn đã thu hồi"
        >
          <div
            className={cn(
              "inline-block rounded-2xl px-4 py-2 text-sm leading-relaxed shadow",
              bubbleWidthClass,
              isSelf
                ? "border border-orange-200 bg-orange-50 text-orange-700"
                : "border border-slate-200 bg-slate-50 text-slate-700",
            )}
          >
            <p className="break-words whitespace-pre-line">
              Tin nhắn này đã được thu hồi.
            </p>
          </div>
        </div>
      )

      const messageRowClass = cn(
        "message-wrapper relative flex w-full min-w-0 max-w-full items-center gap-1", 
        isSelf ? "self-end justify-end" : "self-start justify-start",
      )

      const bubbleStackClass = cn(
        "flex min-w-0 flex-col gap-1",                        
        canRecall ? "max-w-[calc(100%-40px)]" : "max-w-full", 
        isSelf ? "items-end" : "items-start",
      )

      const shouldShowSyncingNotice = canRecall && !hasText && attachmentsUrls.length === 0

      const attachmentsBlock = attachmentGroups ? (
        <div className={messageRowClass} data-message-wrapper>
          <div className={cn("flex w-full items-center gap-2", isSelf ? "justify-end" : "justify-start")}
            data-attachment-wrapper
          >
            {renderRecallButton()}
            <div className={bubbleStackClass}>
              {renderMetaLabelOnce()}
              <div className="flex flex-col gap-2">
                {renderAttachmentGallery(attachmentGroups.images, isSelf)}
                {renderVideoAttachments(attachmentGroups.videos, isSelf)}
                {renderAudioAttachments(attachmentGroups.audios, isSelf)}
                {renderDocumentAttachments(attachmentGroups.documents, isSelf)}
                {renderGenericAttachments(attachmentGroups.others, isSelf)}
              </div>
            </div>
          </div>
        </div>
      ) : null

      const textBubble = hasText ? (
        <div className={messageRowClass} data-message-wrapper>
          {renderRecallButton()}
          <div className={bubbleStackClass}>
            {renderMetaLabelOnce()}
            <div
              className={cn(
                "inline-block rounded-2xl px-4 py-2 text-sm leading-relaxed shadow",
                bubbleWidthClass,
                isSelf ? "self-end" : "self-start",
                isSelf
                  ? "bg-orange-500 text-white"
                  : "border border-slate-200/70 bg-white text-slate-800",
              )}
            >
              <p className="break-words whitespace-pre-line text-left" style={textWrapStyle}>{message.text}</p>
            </div>
          </div>
        </div>
      ) : shouldShowSyncingNotice ? (
        <div className={messageRowClass} data-message-wrapper>
          {renderRecallButton()}
          <div className={bubbleStackClass}>
            {renderMetaLabelOnce()}
            <div className="inline-block max-w-full rounded-2xl border border-orange-100 bg-orange-50 px-4 py-2 text-sm text-orange-600 shadow">
              <p className="break-words whitespace-pre-line">
                Tin nhắn đang được đồng bộ...
              </p>
            </div>
          </div>
        </div>
      ) : null

      const showEditedLabel = Boolean(message.edited && !message.deleted)
      const isEditingMessage = Boolean(editingMessage?.id && message.id && editingMessage.id === message.id)

      const editingBadge = isEditingMessage ? (
        <span className="text-[11px] font-semibold uppercase tracking-wide text-orange-500">
          Đang chỉnh sửa tin nhắn này
        </span>
      ) : null

      return (
        <div key={messageKey} className={cn("relative flex", isSelf ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "flex w-full min-w-0 flex-col gap-2",
              isSelf ? "items-end text-right" : "items-start text-left",
            )}
          >
            <div className="flex items-center gap-1">
              <p
                className={cn(
                  "text-[11px] font-semibold uppercase tracking-wide",
                  isSelf ? "text-orange-500/80" : "text-slate-500",
                )}
              >
                {isSelf ? "Bạn" : message.from}
              </p>
            </div>
            {attachmentsBlock}
            {message.deleted ? deletedNotice : textBubble}
            {editingBadge}
            {showEditedLabel ? (
              <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Đã chỉnh sửa</span>
            ) : null}
          </div>
        </div>
      )
    },
    [
      closeMessageMenu,
      editingMessage?.id,
      handleRecallMessage,
      handleStartEditingMessage,
      handleToggleMessageMenu,
      openMessageMenu,
      recallingMessageId,
      renderAttachmentGallery,
      renderAudioAttachments,
      renderDocumentAttachments,
      renderGenericAttachments,
      renderVideoAttachments,
      user?.username,
    ],
  )

  if (!partner || !isMessengerOpen) {
    return null
  }

  const composerIsEditing = Boolean(editingMessage?.id)
  const isSavingCurrentEdit = Boolean(editingMessage?.id && savingEditMessageId === editingMessage.id)
  const editingValue = editingMessage?.value ?? ""
  const trimmedEditingValue = editingValue.trim()
  const disableEditSaveButton =
    !composerIsEditing ||
    isSavingCurrentEdit ||
    trimmedEditingValue.length === 0 ||
    trimmedEditingValue === editingOriginalContent
  const composerInputDisabled = composerIsEditing ? isSavingCurrentEdit : isSending

  const conversationInfoBanner = (
    <div className="mb-3 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-3 shadow-sm">
      <div className="relative h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-white">
        {avatar ? (
          <Image src={avatar} alt={`Ảnh đại diện ${displayName}`} fill className="object-cover" sizes="48px" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-primary">
            {initials}
          </div>
        )}
      </div>
      <div className="flex flex-col text-left">
        <span className="text-sm font-semibold text-slate-900">{displayName}</span>
        <span className="text-xs text-slate-600">Hãy gửi lời chào đầu tiên tới {displayName}.</span>
        <span className="text-xs text-slate-500">Kéo xuống để tiếp tục xem tin nhắn.</span>
      </div>
    </div>
  )

  const hasChatErrors = chatErrors.length > 0

  return (
    <div className="fixed bottom-6 right-6 z-[60] w-[360px] max-w-[90vw]">
      <div className="flex h-[480px] flex-col overflow-hidden rounded-3xl border border-primary/20 bg-white shadow-[0_28px_64px_-28px_rgba(15,23,42,0.35)]">
        <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-full border border-white/40 bg-white/80">
              {avatar ? (
                <Image src={avatar} alt={`Ảnh đại diện ${displayName}`} fill className="object-cover" sizes="40px" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-primary">
                  {initials}
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold">{displayName}</p>
              <p className="text-xs text-primary-foreground/80">Đang trò chuyện</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeConversation}
            className="rounded-full p-1.5 text-primary-foreground transition hover:bg-primary/20 cursor-pointer"
            aria-label="Đóng cửa sổ chat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="relative flex-1 space-y-3 overflow-x-hidden overflow-y-auto bg-slate-50 px-4 py-4"
        >
          {isInitialLoading ? (
            <div className="flex h-full items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-orange-200 bg-white shadow-sm">
                <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
              </span>
            </div>
          ) : (
            <>
              {isLoadingMore ? (
                <div className="pointer-events-none absolute left-0 right-0 top-2 flex justify-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-orange-200 bg-white/95 shadow-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                  </span>
                </div>
              ) : null}
              {conversationInfoBanner}
              {messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  Hãy gửi lời chào đầu tiên tới {displayName}.
                </p>
              ) : (
                messages.map(renderMessage)
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
        <div className="border-t bg-white px-4 py-3">
          {hasChatErrors ? (
            <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-700">
                  <AlertCircle className="h-4 w-4" />
                  <p className="text-sm font-semibold">Không thể gửi tin nhắn</p>
                </div>
                <button
                  type="button"
                  onClick={clearChatErrors}
                  className="text-xs font-semibold text-rose-600 transition hover:text-rose-800"
                >
                  Ẩn tất cả
                </button>
              </div>
              <div className="space-y-2">
                {chatErrors.map((error) => (
                  <div key={error.id} className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-white/80 px-3 py-2 text-sm text-rose-700">
                    <div className="flex-1 text-left">
                      <p className="leading-5">{error.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissChatError(error.id)}
                      className="rounded-full p-1 text-rose-500 transition hover:bg-rose-100"
                      aria-label="Ẩn thông báo lỗi"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {composerIsEditing ? (
            <div className="mb-3 flex items-center justify-between rounded-2xl bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-600">
              <span>Đang chỉnh sửa tin nhắn</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white px-3 py-1 text-[11px] font-semibold text-orange-500 transition hover:bg-orange-50 disabled:opacity-60"
                onClick={handleCancelEditing}
                disabled={isSavingCurrentEdit}
              >
                <X className="h-3 w-3" />
                Huỷ
              </button>
            </div>
          ) : null}
          {attachments.length > 0 ? (
            <div className="mb-3 flex flex-wrap gap-3">
              {attachments.map((attachment, index) => {
                const key = `${attachment.file.name}-${index}-${attachment.kind}`
                const baseClass = cn(
                  "relative overflow-hidden rounded-xl border border-slate-200/80 bg-white",
                  attachment.kind === "document"
                    ? "flex h-20 min-w-[190px] items-center px-3"
                    : attachment.kind === "audio"
                      ? "flex h-20 min-w-[220px] items-center px-3"
                      : attachment.kind === "video"
                        ? "h-24 w-32"
                        : "h-20 w-20",
                )
                return (
                  <div key={key} className={baseClass}>
                    {attachment.kind === "image" && attachment.preview ? (
                      <img src={attachment.preview} alt={`Tệp chuẩn bị gửi ${index + 1}`} className="h-full w-full object-cover" />
                    ) : null}
                    {attachment.kind === "video" && attachment.preview ? (
                      <video
                        src={attachment.preview}
                        controls
                        className="h-full w-full object-cover"
                        preload="metadata"
                      >
                        Trình duyệt không hỗ trợ phát video.
                      </video>
                    ) : null}
                    {attachment.kind === "audio" && attachment.preview ? (
                      <div className="flex w-full flex-col gap-2 text-xs text-slate-600">
                        <div className="flex items-center gap-2 font-semibold text-slate-700">
                          <Music2 className="h-4 w-4" />
                          <span className="line-clamp-1">{attachment.file.name}</span>
                        </div>
                        <audio controls src={attachment.preview} className="w-full" preload="metadata" />
                      </div>
                    ) : null}
                    {attachment.kind === "document" ? (
                      <div className="flex w-full items-center gap-2 text-xs text-slate-700">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex-1">
                          <p className="line-clamp-2 font-semibold">{attachment.file.name}</p>
                          <p className="text-[10px] text-slate-500">{formatFileSize(attachment.file.size)}</p>
                        </div>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(index)}
                      disabled={isSending}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80 disabled:cursor-not-allowed"
                      aria-label={`Huỷ tệp ${index + 1}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                    {isSending ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55 text-xs font-semibold text-white">
                        {attachment.progress}%
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : null}
          {composerError ? (
            <div className="mb-3 flex items-start justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-600">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{composerError}</span>
              </div>
              <button
                type="button"
                onClick={clearComposerError}
                className="rounded-full p-1 text-rose-500 transition hover:bg-rose-100"
                aria-label="Ẩn thông báo lỗi soạn tin"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
            multiple
            className="hidden"
            onChange={handleFileChange}
            aria-hidden="true"
          />
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 transition focus-within:border-primary focus-within:bg-white">
            <button
              type="button"
              onClick={handleTriggerAttachment}
              disabled={composerIsEditing || isSending}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Đính kèm tệp"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <textarea
              ref={messageInputRef}
              value={inputValue}
              onChange={(event) => handleComposerChange(event.target.value)}
              onKeyDown={handleInputKeyDown}
              onInput={(event) => adjustMessageInputHeight(event.currentTarget)}
              placeholder={composerIsEditing ? "Chỉnh sửa tin nhắn" : `Nhắn tin cho ${displayName}`}
              className="max-h-[200px] min-h-[42px] flex-1 resize-none bg-transparent py-2 text-sm leading-6 text-slate-700 placeholder:text-slate-400 focus:outline-none"
              disabled={composerInputDisabled}
              rows={1}
              aria-label="Nội dung tin nhắn"
              spellCheck={false}
            />
            {composerIsEditing ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={handleCancelEditing}
                  disabled={isSavingCurrentEdit}
                  aria-label="Huỷ chỉnh sửa"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-primary transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => void handleSubmitEditMessage()}
                  disabled={disableEditSaveButton}
                  aria-label="Lưu tin nhắn"
                >
                  {isSavingCurrentEdit ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSendMessage()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                disabled={isSending}
                aria-label="Gửi tin nhắn"
              >
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
        {lightbox ? (
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center gap-4 bg-black/80 p-6"
            onClick={closeLightbox}
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                closeLightbox()
              }}
              className="absolute right-6 top-6 rounded-full border border-white/30 bg-white/10 p-2 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              aria-label="Đóng ảnh xem trước"
            >
              <X className="h-5 w-5" />
            </button>
            {lightbox.items.length > 1 ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  stepLightbox(-1)
                }}
                className="rounded-full border border-white/30 bg-white/10 p-3 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                aria-label="Ảnh trước"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            ) : null}
            <div
              className="relative flex max-h-[80vh] max-w-[85vw] items-center justify-center"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={lightbox.items[lightbox.index]}
                alt={`Ảnh đính kèm ${lightbox.index + 1}`}
                className="max-h-[80vh] max-w-[85vw] rounded-3xl object-contain shadow-2xl"
              />
              {lightbox.items.length > 1 ? (
                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                  {lightbox.index + 1}/{lightbox.items.length}
                </span>
              ) : null}
            </div>
            {lightbox.items.length > 1 ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  stepLightbox(1)
                }}
                className="rounded-full border border-white/30 bg-white/10 p-3 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default ChatFloatingPanel

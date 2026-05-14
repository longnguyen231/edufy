"use client"

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useAuth } from "@/src/hook/useAuth"
import { useWebSocket } from "@/src/context/WebSocketContext"
import messageService, { type ConversationSummaryItem, type MessageHistoryItem } from "@/src/service/message"
import {
  ChatContextType,
  ChatConversation,
  ChatErrorNotice,
  ChatMessage,
  ChatPartnerMeta,
  ChatSendPayload,
} from "../type/message"

const ChatContext = createContext<ChatContextType | null>(null)

const normalizeUsername = (value: string) => value.trim().toLowerCase()

const keepLatestMeta = (
  current: ChatPartnerMeta | undefined,
  incoming: ChatPartnerMeta,
): ChatPartnerMeta => {
  return {
    username: incoming.username,
    displayName: incoming.displayName ?? current?.displayName ?? incoming.username,
    avatar: incoming.avatar ?? current?.avatar ?? null,
  }
}

const DEFAULT_HISTORY_PAGE_SIZE = 10

const sanitizeMessageId = (value?: string | number | null) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : undefined
  }
  if (typeof value !== "string") {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

const normalizeText = (value?: string | null) => (typeof value === "string" ? value.trim() : "")

const attachmentsAreEqual = (first?: string[], second?: string[]) => {
  const safeFirst = Array.isArray(first) ? first : []
  const safeSecond = Array.isArray(second) ? second : []
  if (safeFirst.length !== safeSecond.length) {
    return false
  }
  return safeFirst.every((item, index) => item === safeSecond[index])
}

const isSameMessageContent = (candidate: ChatMessage, incoming: ChatMessage) => {
  return (
    normalizeUsername(candidate.from) === normalizeUsername(incoming.from) &&
    normalizeUsername(candidate.to) === normalizeUsername(incoming.to) &&
    normalizeText(candidate.text) === normalizeText(incoming.text) &&
    attachmentsAreEqual(candidate.attachments, incoming.attachments)
  )
}

const mergeMessageContent = (previous: ChatMessage, incoming: ChatMessage): ChatMessage => {
  const merged: ChatMessage = { ...previous, ...incoming }
  if (merged.deleted) {
    merged.edited = false
    return merged
  }

  if (typeof incoming.edited === "boolean") {
    merged.edited = incoming.edited
    return merged
  }

  const previousText = normalizeText(previous.text)
  const incomingText = normalizeText(incoming.text ?? merged.text)
  if (previousText.length > 0 && incomingText.length > 0 && previousText !== incomingText) {
    merged.edited = true
  }

  return merged
}

const dedupeMessages = (messages: ChatMessage[], incoming: ChatMessage): ChatMessage[] => {
  if (incoming.id) {
    const byIdIndex = messages.findIndex((m) => m.id === incoming.id)
    if (byIdIndex !== -1) {
      const next = [...messages]
      next[byIdIndex] = mergeMessageContent(next[byIdIndex], incoming)
      return next
    }
  }
  const incomingTime = new Date(incoming.timestamp).getTime()
  const pendingIdx = messages.findIndex((m) => {
    if (m.id) return false
    if (!isSameMessageContent(m, incoming)) return false
    const candidateTime = new Date(m.timestamp).getTime()
    if (!Number.isFinite(incomingTime) || !Number.isFinite(candidateTime)) {
      return true
    }
    return Math.abs(candidateTime - incomingTime) < 60_000
  })

  if (pendingIdx !== -1) {
    const next = [...messages]
    next[pendingIdx] = mergeMessageContent(next[pendingIdx], incoming)
    return next
  }
  return [...messages, incoming]
}



const toChatMessage = (item: MessageHistoryItem): ChatMessage => {
  const rawAttachments = Array.isArray(item.attachments) ? item.attachments : []
  const attachmentUrls = rawAttachments.filter((value): value is string => typeof value === "string" && value.length > 0)

  return {
    id: sanitizeMessageId(item.id ?? null),
    from: item.senderUsername,
    to: item.receiverUsername,
    text: item.deleted ? undefined : item.message ?? undefined,
    attachments: item.deleted ? undefined : attachmentUrls.length > 0 ? attachmentUrls : undefined,
    timestamp: item.createdAt ?? new Date().toISOString(),
    deleted: Boolean(item.deleted),
    edited: false,
  }
}

const buildContentIdentity = (message: ChatMessage) => {
  const from = normalizeUsername(message.from)
  const to = normalizeUsername(message.to)
  const text = normalizeText(message.text)
  const attachments = Array.isArray(message.attachments)
    ? message.attachments
      .map((value) => (typeof value === "string" ? value.trim() : ""))
      .filter((value) => value.length > 0)
    : []
  return ["content", from, to, text, attachments.join("|")].join("::")
}

const buildMessageIdentity = (message: ChatMessage) => {
  return message.id ? `id:${message.id}` : buildContentIdentity(message)
}

const mergeMessage = (prior: ChatMessage | undefined, incoming: ChatMessage): ChatMessage => {
  const merged = { ...(prior ?? {}), ...incoming }
  if (prior?.id && !incoming.id) {
    merged.id = prior.id
  }
  if (incoming.id) {
    merged.id = incoming.id
  }
  return merged
}

const mergeAndSortMessages = (incoming: ChatMessage[], existing: ChatMessage[]) => {
  const combined = [...incoming, ...existing]
  const store = new Map<string, ChatMessage>()
  const byContent = new Map<string, string>()
  const order: string[] = []

  combined.forEach((message) => {
    const idKey = message.id ? buildMessageIdentity(message) : null
    const contentKey = buildContentIdentity(message)

    const existingKey = (idKey && store.has(idKey)) ? idKey : byContent.get(contentKey)
    const previous = existingKey ? store.get(existingKey) : undefined

    const merged = mergeMessage(previous, message)

    let targetKey = existingKey ?? idKey ?? contentKey

    if (existingKey && idKey && existingKey !== idKey) {
      store.delete(existingKey)
      const idx = order.indexOf(existingKey)
      if (idx !== -1) {
        order[idx] = idKey
      }
      targetKey = idKey
    }

    if (!existingKey) {
      order.push(targetKey)
    }

    store.set(targetKey, merged)
    byContent.set(contentKey, targetKey)
  })

  return order
    .map((key) => store.get(key)!)
    .sort((first, second) => new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime())
}

const mergeMessagesPrepend = (incoming: ChatMessage[], existing: ChatMessage[]) => {
  if (!incoming || incoming.length === 0) return existing;

  const incomingInCorrectOrder = [...incoming].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  let result = [...existing];
  for (let i = 0; i < incomingInCorrectOrder.length; i++) {
    result = dedupeMessages(result, incomingInCorrectOrder[i]);
  }
  result.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  return result;
};



const sanitizeAttachmentUrls = (attachments: unknown[] | null | undefined): string[] => {
  if (!Array.isArray(attachments)) {
    return []
  }
  return attachments
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim())
}

const buildHistoryQueryKey = (username: string, peerUsername: string) => {
  return ["chat-history", normalizeUsername(username), normalizeUsername(peerUsername)] as const
}

const buildDisplayName = (firstName?: string | null, lastName?: string | null, fallback?: string) => {
  const segments = [firstName, lastName]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter((part) => part.length > 0)
  if (segments.length === 0) {
    return fallback ?? ""
  }
  return segments.join(" ")
}

const extractAvatarUrl = (avatar?: string | null) => {
  if (typeof avatar !== "string") {
    return null
  }
  const trimmed = avatar.trim()
  return trimmed.length > 0 ? trimmed : null
}

const toConversationSummaryMessage = (item: ConversationSummaryItem, currentUsername: string): ChatMessage | null => {
  const counterpart = typeof item.counterpartUsername === "string" ? item.counterpartUsername.trim() : ""
  if (!counterpart) {
    return null
  }

  const rawMessage = typeof item.message === "string" ? item.message : ""
  const trimmedMessage = rawMessage.trim()
  const text = trimmedMessage.length > 0 ? trimmedMessage : undefined
  const attachments = sanitizeAttachmentUrls(item.attachments)
  const timestamp = typeof item.createdAt === "string" && item.createdAt.trim().length > 0
    ? item.createdAt
    : new Date().toISOString()

  const typeLabel = typeof item.type === "string" ? item.type.trim().toUpperCase() : ""
  const isSentByCurrentUser = typeLabel === "SENT"

  const from = isSentByCurrentUser ? currentUsername : counterpart
  const to = isSentByCurrentUser ? counterpart : currentUsername

  return {
    from,
    to,
    text,
    attachments: attachments.length > 0 ? attachments : undefined,
    timestamp,
  }
}

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return "Không thể tải danh sách trò chuyện. Vui lòng thử lại."
}

type ConversationMap = Record<string, ChatConversation>

type IncomingMessageDTO = {
  id?: string | number | null
  messageId?: string | number | null
  from?: string | null
  to?: string | null
  text?: string | null
  attachments?: unknown[] | null
  createdAt?: string | null
  timestamp?: string | null
  deleted?: boolean | null
  isDeleted?: boolean | null
}

type IncomingErrorMessageDTO = {
  type?: string | null
  message?: string | null
}

const DEFAULT_CHAT_ERROR_DESCRIPTION = "Tin nhắn không hợp lệ. Vui lòng kiểm tra lại."
const generateChatErrorId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth()
  const { subscribe, send, connected } = useWebSocket()
  const queryClient = useQueryClient()
  const [conversationMap, setConversationMap] = useState<ConversationMap>({})
  const [conversationOrder, setConversationOrder] = useState<string[]>([])
  const [activePeer, setActivePeer] = useState<string | null>(null)
  const [isMessengerOpen, setIsMessengerOpen] = useState(false)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const [isConversationListLoading, setIsConversationListLoading] = useState(false)
  const [conversationListError, setConversationListError] = useState<string | null>(null)
  const [hasRequestedConversationList, setHasRequestedConversationList] = useState(false)
  const [chatErrors, setChatErrors] = useState<ChatErrorNotice[]>([])
  const subscriptionRef = useRef<(() => void) | null>(null)
  const activePeerRef = useRef<string | null>(null)
  const messengerOpenRef = useRef<boolean>(false)

  useEffect(() => {
    activePeerRef.current = activePeer
  }, [activePeer])

  useEffect(() => {
    messengerOpenRef.current = isMessengerOpen
  }, [isMessengerOpen])

  useEffect(() => {
    setHasRequestedConversationList(false)
    setConversationListError(null)
    setIsConversationListLoading(false)
    setChatErrors([])
  }, [user?.username])

  const upsertConversation = useCallback(
    (peerUsername: string, update: (current: ChatConversation) => ChatConversation, meta?: ChatPartnerMeta) => {
      const normalized = normalizeUsername(peerUsername)

      setConversationMap((previous) => {
        const existing = previous[normalized]
        const partnerMeta = keepLatestMeta(existing?.partner, {
          username: peerUsername,
          displayName: meta?.displayName ?? existing?.partner.displayName ?? peerUsername,
          avatar: meta?.avatar ?? existing?.partner.avatar ?? null,
        })

        const baseConversation: ChatConversation = existing ?? {
          partner: partnerMeta,
          messages: [],
          unreadCount: 0,
          lastMessageAt: 0,
          hasMoreHistory: true,
          historyNextPage: 0,
          historySize: DEFAULT_HISTORY_PAGE_SIZE,
          historyTotal: 0,
          isHistoryLoading: false,
        }

        const nextConversation = update({ ...baseConversation, partner: partnerMeta })

        return {
          ...previous,
          [normalized]: {
            ...nextConversation,
            partner: keepLatestMeta(nextConversation.partner, partnerMeta),
          },
        }
      })

      setConversationOrder((previous) => {
        const withoutPeer = previous.filter((item) => item !== normalized)
        return [normalized, ...withoutPeer]
      })
    },
    [],
  )

  const conversations = useMemo(() => {
    return conversationOrder
      .map((key) => conversationMap[key])
      .filter((conversation): conversation is ChatConversation => Boolean(conversation))
  }, [conversationMap, conversationOrder])

  const activeConversation = useMemo(() => {
    if (!activePeer) {
      return null
    }
    return conversationMap[activePeer] ?? null
  }, [activePeer, conversationMap])

  const syncPartnerMeta = useCallback(
    (partner: ChatPartnerMeta) => {
      if (!partner.username) {
        return
      }
      const normalized = normalizeUsername(partner.username)
      setConversationMap((previous) => {
        const existing = previous[normalized]
        if (!existing) {
          return {
            ...previous,
            [normalized]: {
              partner: keepLatestMeta(undefined, partner),
              messages: [],
              unreadCount: 0,
              lastMessageAt: 0,
              hasMoreHistory: true,
              historyNextPage: 0,
              historySize: DEFAULT_HISTORY_PAGE_SIZE,
              historyTotal: 0,
              isHistoryLoading: false,
            },
          }
        }
        return {
          ...previous,
          [normalized]: {
            ...existing,
            partner: keepLatestMeta(existing.partner, partner),
          },
        }
      })
      setConversationOrder((previous) => (previous.includes(normalized) ? previous : [...previous, normalized]))
    },
    [],
  )

  const loadConversationSummaries = useCallback(
    async (options?: { force?: boolean }) => {
      if (!user?.username?.trim()) {
        setHasRequestedConversationList(true)
        setConversationListError("Bạn cần đăng nhập để xem danh sách trò chuyện.")
        return
      }

      if (isConversationListLoading) {
        return
      }

      if (hasRequestedConversationList && !options?.force) {
        return
      }

      setHasRequestedConversationList(true)
      setIsConversationListLoading(true)
      setConversationListError(null)

      const username = user.username.trim()

      try {
        const payload = await messageService.getConversationSummaries({
          username,
          page: 0,
          size: 10,
        })
        const records = Array.isArray(payload?.data) ? payload.data : []

        for (let index = records.length - 1; index >= 0; index -= 1) {
          const item = records[index]
          const counterpart = typeof item?.counterpartUsername === "string" ? item.counterpartUsername.trim() : ""
          if (!counterpart) {
            continue
          }

          const partnerMeta: ChatPartnerMeta = {
            username: counterpart,
            displayName: buildDisplayName(item?.firstName, item?.lastName, counterpart) || counterpart,
            avatar: extractAvatarUrl(item?.avatar),
          }

          const summaryMessage = toConversationSummaryMessage(item, username)

          upsertConversation(
            counterpart,
            (current) => {
              const updatedMessages = summaryMessage
                ? dedupeMessages(current.messages, summaryMessage)
                : current.messages
              const summaryTimestamp = summaryMessage
                ? new Date(summaryMessage.timestamp).getTime()
                : Number.NaN

              const nextLastMessageAt = Number.isNaN(summaryTimestamp)
                ? current.lastMessageAt
                : Math.max(summaryTimestamp, current.lastMessageAt)

              return {
                ...current,
                partner: keepLatestMeta(current.partner, partnerMeta),
                messages: updatedMessages,
                lastMessageAt: nextLastMessageAt > 0 ? nextLastMessageAt : current.lastMessageAt,
              }
            },
            partnerMeta,
          )
        }
      } catch (error) {
        setConversationListError(getErrorMessage(error))
      } finally {
        setIsConversationListLoading(false)
      }
    },
    [
      hasRequestedConversationList,
      isConversationListLoading,
      upsertConversation,
      user?.username,
    ],
  )

  const markConversationAsRead = useCallback((username: string) => {
    const normalized = normalizeUsername(username)
    setConversationMap((previous) => {
      const existing = previous[normalized]
      if (!existing) {
        return previous
      }
      return {
        ...previous,
        [normalized]: {
          ...existing,
          unreadCount: 0,
        },
      }
    })
  }, [])

  const loadConversationHistory = useCallback(
    async (peerUsername: string, options?: { reset?: boolean }) => {
      if (!user?.username) {
        throw new Error("Bạn cần đăng nhập để xem lịch sử trò chuyện.")
      }

      const requesterUsername = user.username as string
      const normalized = normalizeUsername(peerUsername)
      const reset = options?.reset ?? false
      const existing = conversationMap[normalized]
      const pageSize = existing?.historySize ?? DEFAULT_HISTORY_PAGE_SIZE
      const pageToLoad = reset ? 0 : existing?.historyNextPage ?? 0
      const queryKey = buildHistoryQueryKey(requesterUsername, peerUsername)

      if (!reset && (existing?.isHistoryLoading || existing?.hasMoreHistory === false)) {
        return
      }

      upsertConversation(
        peerUsername,
        (current) => ({
          ...current,
          isHistoryLoading: true,
          ...(reset
            ? {
              messages: [],
              hasMoreHistory: true,
              historyNextPage: 0,
              historyTotal: 0,
            }
            : {}),
        }),
        existing?.partner ?? { username: peerUsername },
      )


      try {
        if (reset) {
          await queryClient.invalidateQueries({ queryKey })
        }

        const payload = await messageService.getConversationHistory({
          senderUsername: requesterUsername,
          receiverUsername: peerUsername,
          page: pageToLoad,
          size: pageSize,
        })

        const records = Array.isArray(payload?.data) ? payload.data : []
        const metadata = payload?.metadata ?? {}
        const responsePage = typeof metadata.page === "number" ? metadata.page : pageToLoad
        const responseSize = typeof metadata.size === "number" ? metadata.size : pageSize
        const responseTotal = typeof metadata.total === "number" ? metadata.total : existing?.historyTotal ?? 0

        const incomingMessages = records.map(toChatMessage)
        const hasMore =
          incomingMessages.length === responseSize && (responseTotal > 0 ? (responsePage + 1) * responseSize < responseTotal : true)
        const nextPage = responsePage + 1

        upsertConversation(
          peerUsername,
          (current) => {
            const mergedMessages = mergeMessagesPrepend(incomingMessages, current.messages)

            return {
              ...current,
              messages: mergedMessages,
              historyNextPage: nextPage,
              historySize: responseSize,
              historyTotal: responseTotal,
              hasMoreHistory: hasMore,
              isHistoryLoading: false,
            }
          },
          existing?.partner ?? { username: peerUsername },
        )
      } catch (error) {
        upsertConversation(
          peerUsername,
          (current) => ({
            ...current,
            isHistoryLoading: false,
          }),
          existing?.partner ?? { username: peerUsername },
        )
        throw error instanceof Error ? error : new Error("Không thể tải lịch sử trò chuyện.")
      }
    },
    [conversationMap, queryClient, upsertConversation, user?.username],
  )

  const openConversation = useCallback(
    (partner: ChatPartnerMeta) => {
      if (!partner.username) {
        return
      }
      const normalized = normalizeUsername(partner.username)
      upsertConversation(
        partner.username,
        (current) => ({
          ...current,
          partner: keepLatestMeta(current.partner, partner),
          unreadCount: 0,
        }),
        partner,
      )
      setActivePeer(normalized)
      setIsMessengerOpen(true)
      setIsInboxOpen(false)

      const existingConversation = conversationMap[normalized]
      const shouldReset = !existingConversation || existingConversation.historyNextPage === 0
      void loadConversationHistory(partner.username, { reset: shouldReset })
    },
    [conversationMap, loadConversationHistory, upsertConversation],
  )

  const closeConversation = useCallback(() => {
    setIsMessengerOpen(false)
    setActivePeer(null)
  }, [])

  const toggleInbox = useCallback((open?: boolean) => {
    setIsInboxOpen((previous) => (typeof open === "boolean" ? open : !previous))
  }, [])

  useEffect(() => {
    if (isInboxOpen) {
      void loadConversationSummaries()
    }
  }, [isInboxOpen, loadConversationSummaries])

  const refreshConversationList = useCallback(async () => {
    await loadConversationSummaries({ force: true })
  }, [loadConversationSummaries])

  const sendMessage = useCallback(
    async ({ to, text, attachments, partner }: ChatSendPayload) => {
      if (!user?.username) {
        throw new Error("Bạn cần đăng nhập để gửi tin nhắn.")
      }

      const trimmedText = text?.trim()
      const sanitizedAttachments = attachments
        ?.map((url) => (typeof url === "string" ? url.trim() : ""))
        .filter((url) => url.length > 0) ?? []

      if (!trimmedText && sanitizedAttachments.length === 0) {
        throw new Error("Vui lòng nhập nội dung hoặc đính kèm ảnh trước khi gửi.")
      }

      if (!to) {
        throw new Error("Không xác định được người nhận tin nhắn.")
      }

      if (!connected) {
        throw new Error("Kết nối chat chưa sẵn sàng. Vui lòng thử lại sau.")
      }

      const timestamp = new Date().toISOString();
      const message: ChatMessage = {
        from: user.username,
        to,
        text: trimmedText || undefined,
        attachments: sanitizedAttachments.length > 0 ? sanitizedAttachments : undefined,
        timestamp,
        edited: false,
      }
      try {
        const outboundPayload = {
          from: message.from,
          to: message.to,
          text: message.text,
          attachments: sanitizedAttachments.length > 0 ? sanitizedAttachments : undefined,
          createdAt: timestamp,
        }
        send('/app/private-message', outboundPayload)
      } catch (error) {
        throw new Error("Không thể gửi tin nhắn qua máy chủ. Vui lòng thử lại.")
      }

      const partnerMeta: ChatPartnerMeta = partner ?? { username: to }

      upsertConversation(
        to,
        (current) => ({
          ...current,
          partner: keepLatestMeta(current.partner, partnerMeta),
          messages: [...current.messages, { ...message, id: undefined }],
          unreadCount: 0,
          lastMessageAt: Date.now(),
        }),
        partnerMeta,
      )

      setActivePeer(normalizeUsername(to))
      setIsMessengerOpen(true)
      setIsInboxOpen(false)
    },
    [connected, send, upsertConversation, user?.username],
  )

  const recallMessage = useCallback(
    async (peerUsername: string, messageId: string) => {
      const normalizedPeer = peerUsername.trim()
      const sanitizedId = sanitizeMessageId(messageId)

      if (!normalizedPeer) {
        throw new Error("Không xác định được người nhận tin nhắn để thu hồi.")
      }

      if (!sanitizedId) {
        throw new Error("Không tìm thấy mã tin nhắn để thu hồi.")
      }

      await messageService.recallMessage(sanitizedId)

      upsertConversation(
        normalizedPeer,
        (current) => {
          const targetIndex = current.messages.findIndex((message) => message.id === sanitizedId)
          if (targetIndex === -1) {
            return current
          }

          const nextMessages = [...current.messages]
          nextMessages[targetIndex] = {
            ...nextMessages[targetIndex],
            text: undefined,
            attachments: undefined,
            deleted: true,
          }

          return {
            ...current,
            messages: nextMessages,
          }
        },
        { username: normalizedPeer },
      )
    },
    [upsertConversation],
  )

  const editMessage = useCallback(
    async (peerUsername: string, messageId: string, nextText: string) => {
      const normalizedPeer = peerUsername.trim()
      const sanitizedId = sanitizeMessageId(messageId)
      const trimmedText = nextText.trim()

      if (!normalizedPeer) {
        throw new Error("Không xác định được người nhận để chỉnh sửa tin nhắn.")
      }

      if (!sanitizedId) {
        throw new Error("Không tìm thấy mã tin nhắn để chỉnh sửa.")
      }

      if (!trimmedText) {
        throw new Error("Nội dung tin nhắn mới không được để trống.")
      }

      await messageService.updateMessage(sanitizedId, { message: trimmedText })

      upsertConversation(
        normalizedPeer,
        (current) => {
          const targetIndex = current.messages.findIndex((message) => message.id === sanitizedId)
          if (targetIndex === -1) {
            return current
          }

          const nextMessages = [...current.messages]
          nextMessages[targetIndex] = {
            ...nextMessages[targetIndex],
            text: trimmedText,
            edited: true,
            deleted: false,
          }

          return {
            ...current,
            messages: nextMessages,
          }
        },
        { username: normalizedPeer },
      )
    },
    [upsertConversation],
  )

  useEffect(() => {
    if (!isAuthenticated || !user?.username || !connected) {
      setConversationMap({})
      setConversationOrder([])
      setActivePeer(null)
      setIsMessengerOpen(false)
      setIsInboxOpen(false)
      setIsConversationListLoading(false)
      setConversationListError(null)
      setHasRequestedConversationList(false)
      setChatErrors([])
      if (subscriptionRef.current) {
        subscriptionRef.current()
        subscriptionRef.current = null
      }
      return
    }

    const currentUsername = normalizeUsername(user.username)

    const handleIncomingMessage = (payload: IncomingMessageDTO) => {
      if (!payload) {
        return
      }

      const senderUsername = typeof payload.from === "string" ? payload.from.trim() : ""
      const receiverUsername = typeof payload.to === "string" ? payload.to.trim() : ""
      if (!senderUsername || !receiverUsername) {
        return
      }

      const trimmedAttachments = sanitizeAttachmentUrls(payload.attachments)
      const rawId = payload.id ?? payload.messageId ?? null
      const rawCreatedAt = typeof payload.createdAt === "string" ? payload.createdAt.trim() : ""
      const rawTimestamp = typeof payload.timestamp === "string" ? payload.timestamp.trim() : ""
      const resolvedTimestamp =
        (rawTimestamp && rawTimestamp.length > 0)
          ? rawTimestamp
          : (rawCreatedAt && rawCreatedAt.length > 0)
            ? rawCreatedAt
            : new Date().toISOString();

      const rawDeleted = payload.deleted ?? payload.isDeleted ?? (payload as Record<string, unknown>)?.is_deleted
      const isDeleted = rawDeleted === true || rawDeleted === "true"
      const rawEdited =
        (payload as Record<string, unknown>)?.edited ??
        (payload as Record<string, unknown>)?.isEdited ??
        (payload as Record<string, unknown>)?.is_edited
      const isEdited = rawEdited === true || rawEdited === "true"

      if (isDeleted) {
        console.log("💬 WS thu hồi tin nhắn", {
          rawId,
          hasId: Boolean(rawId),
          from: payload.from,
          to: payload.to,
          createdAt: payload.createdAt,
          timestamp: payload.timestamp,
          deleted: isDeleted,
          rawPayload: payload,
        })
      }

      const text = typeof payload.text === "string" ? payload.text : undefined

      const sanitizedMessage: ChatMessage = {
        id: sanitizeMessageId(rawId),
        from: senderUsername,
        to: receiverUsername,
        text: isDeleted ? undefined : text,
        attachments: isDeleted ? undefined : trimmedAttachments.length > 0 ? trimmedAttachments : undefined,
        timestamp: resolvedTimestamp,
        deleted: isDeleted,
        edited: isDeleted ? false : isEdited,
      }

      const isSelf = normalizeUsername(sanitizedMessage.from) === currentUsername
      const peerCandidate = isSelf ? sanitizedMessage.to : sanitizedMessage.from
      const peerUsername = typeof peerCandidate === "string" ? peerCandidate.trim() : ""

      if (!peerUsername) {
        return
      }

      const normalizedPeer = normalizeUsername(peerUsername)
      const existingConversation = conversationMap[normalizedPeer]
      const isActive = activePeerRef.current === normalizedPeer && messengerOpenRef.current

      upsertConversation(
        peerUsername,
        (current) => {
          const nextMessages = dedupeMessages(current.messages, {
            ...sanitizedMessage,
            text: sanitizedMessage.deleted ? undefined : sanitizedMessage.text,
            attachments: sanitizedMessage.deleted ? undefined : sanitizedMessage.attachments,
          })
          return {
            ...current,
            messages: nextMessages,
            unreadCount: isSelf ? current.unreadCount : isActive ? 0 : current.unreadCount + 1,
            lastMessageAt: Date.now(),
          }
        },
        { username: peerUsername },
      )

      if (!isSelf) {
        setActivePeer(normalizedPeer)
        setIsMessengerOpen(true)
        setIsInboxOpen(false)
      }
    }

    const handleErrorMessage = (payload: IncomingErrorMessageDTO | null) => {
      const resolvedType = typeof payload?.type === "string" ? payload.type.trim() : ""
      const resolvedMessage =
        typeof payload?.message === "string" && payload.message.trim().length > 0
          ? payload.message.trim()
          : DEFAULT_CHAT_ERROR_DESCRIPTION

      console.log("💬 WS payload lỗi chat", payload)
      console.warn("💬 WS nhận lỗi chat", {
        type: resolvedType,
        message: resolvedMessage,
        rawPayload: payload,
      })

      const notice: ChatErrorNotice = {
        id: generateChatErrorId(),
        type: resolvedType || undefined,
        message: resolvedMessage,
        timestamp: Date.now(),
      }

      setChatErrors((previous) => [...previous, notice])
      toast.error("Gửi tin nhắn thất bại", { description: resolvedMessage })
    }

    const topics = ["/user/queue/messages", "/user/topic/message", "/user/topic/messages"]
    const unsubscribers = topics.map((topic) => subscribe<IncomingMessageDTO>(topic, handleIncomingMessage))
    unsubscribers.push(subscribe<IncomingErrorMessageDTO>("/user/queue/errors", handleErrorMessage))

    subscriptionRef.current = () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe())
    }

    return () => {
      subscriptionRef.current?.()
      subscriptionRef.current = null
    }
  }, [connected, isAuthenticated, subscribe, upsertConversation, user?.username])

  const totalUnread = useMemo(() => {
    return conversations.reduce((sum, conversation) => sum + conversation.unreadCount, 0)
  }, [conversations])

  const dismissChatError = useCallback((id: string) => {
    setChatErrors((previous) => previous.filter((item) => item.id !== id))
  }, [])

  const clearChatErrors = useCallback(() => {
    setChatErrors([])
  }, [])

  const value = useMemo<ChatContextType>(
    () => ({
      conversations,
      activeConversation,
      isMessengerOpen,
      isInboxOpen,
      openConversation,
      closeConversation,
      toggleInbox,
      markConversationAsRead,
      syncPartnerMeta,
      loadConversationHistory,
      sendMessage,
      recallMessage,
      editMessage,
      totalUnread,
      isConversationListLoading,
      conversationListError,
      hasRequestedConversationList,
      refreshConversationList,
      chatErrors,
      dismissChatError,
      clearChatErrors,
    }),
    [
      conversations,
      activeConversation,
      isMessengerOpen,
      isInboxOpen,
      openConversation,
      closeConversation,
      toggleInbox,
      markConversationAsRead,
      syncPartnerMeta,
      loadConversationHistory,
      sendMessage,
      recallMessage,
      editMessage,
      totalUnread,
      isConversationListLoading,
      conversationListError,
      hasRequestedConversationList,
      refreshConversationList,
      chatErrors,
      dismissChatError,
      clearChatErrors,
    ],
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}
export const ChatContextInstance = ChatContext

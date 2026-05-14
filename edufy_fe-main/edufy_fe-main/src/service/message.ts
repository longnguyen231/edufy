import authenticatedApi from "./api"

export type ConversationSummaryItem = {
  counterpartUsername?: string | null
  firstName?: string | null
  lastName?: string | null
  avatar?: string | null
  message?: string | null
  createdAt?: string | null
  attachments?: unknown[] | null
  type?: string | null
}

export type ConversationSummaryResponse = {
  status?: string
  message?: string
  data?: ConversationSummaryItem[]
  metadata?: {
    page?: number
    size?: number
    total?: number
  }
}

export type MessageHistoryItem = {
  id?: string
  senderUsername: string
  receiverUsername: string
  message?: string | null
  createdAt?: string | null
  attachments?: unknown[] | null
  deleted?: boolean
}

export type MessageHistoryResponse = {
  status?: string
  message?: string
  data?: MessageHistoryItem[]
  metadata?: {
    page?: number
    size?: number
    total?: number
  }
}

type ConversationSummaryQuery = {
  username: string
  page?: number
  size?: number
}

type ConversationHistoryQuery = {
  senderUsername: string
  receiverUsername: string
  page?: number
  size?: number
}

const getConversationSummaries = async (
  query: ConversationSummaryQuery,
): Promise<ConversationSummaryResponse> => {
  const { username, page = 0, size = 10 } = query

  const response = await authenticatedApi.get<ConversationSummaryResponse>(
    "/v1/messages/conversations",
    {
      params: {
        username,
        page,
        size,
      },
    },
  )

  return response.data
}

const getConversationHistory = async (
  query: ConversationHistoryQuery,
): Promise<MessageHistoryResponse> => {
  const { senderUsername, receiverUsername, page = 0, size = 10 } = query

  const response = await authenticatedApi.get<MessageHistoryResponse>(
    "/v1/messages",
    {
      params: {
        senderUsername,
        receiverUsername,
        page,
        size,
      },
    },
  )

  return response.data
}

const recallMessage = async (messageId: string): Promise<void> => {
  if (!messageId.trim()) {
    throw new Error("Thiếu mã tin nhắn để thu hồi")
  }

  await authenticatedApi.delete(`/v1/messages/${messageId}`)
}

const updateMessage = async (messageId: string, payload: { message: string }): Promise<void> => {
  if (!messageId.trim()) {
    throw new Error("Thiếu mã tin nhắn để chỉnh sửa")
  }
  const nextContent = payload.message.trim()
  if (!nextContent) {
    throw new Error("Nội dung tin nhắn không được để trống")
  }

  await authenticatedApi.patch(`/v1/messages/${messageId}`, { message: nextContent })
}

const messageService = {
  getConversationSummaries,
  getConversationHistory,
  recallMessage,
  updateMessage,
}

export default messageService


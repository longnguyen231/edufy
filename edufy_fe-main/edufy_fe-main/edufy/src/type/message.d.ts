export interface ChatMessage {
    id?: string
    from: string
    to: string
    text?: string
    attachments?: string[]
    timestamp: string
    deleted?: boolean
    edited?: boolean
}


export interface ChatPartnerMeta {
    username: string
    displayName?: string | null
    avatar?: string | null
}

export interface ChatErrorNotice {
    id: string
    type?: string
    message: string
    timestamp: number
}

export interface ChatConversation {
    partner: ChatPartnerMeta
    messages: ChatMessage[]
    unreadCount: number
    lastMessageAt: number
    hasMoreHistory: boolean
    historyNextPage: number
    historySize: number
    historyTotal: number
    isHistoryLoading: boolean
}

export interface ChatSendPayload {
    to: string
    text?: string
    attachments?: string[]
    partner?: ChatPartnerMeta
}

export interface ChatContextType {
    conversations: ChatConversation[]
    activeConversation: ChatConversation | null
    isMessengerOpen: boolean
    isInboxOpen: boolean
    openConversation: (partner: ChatPartnerMeta) => void
    closeConversation: () => void
    toggleInbox: (open?: boolean) => void
    markConversationAsRead: (username: string) => void
    syncPartnerMeta: (partner: ChatPartnerMeta) => void
    sendMessage: (payload: ChatSendPayload) => Promise<void>
    recallMessage: (username: string, messageId: string) => Promise<void>
    editMessage: (username: string, messageId: string, nextText: string) => Promise<void>
    loadConversationHistory: (username: string, options?: { reset?: boolean }) => Promise<void>
    totalUnread: number
    isConversationListLoading: boolean
    conversationListError: string | null
    hasRequestedConversationList: boolean
    refreshConversationList: () => Promise<void>
    chatErrors: ChatErrorNotice[]
    dismissChatError: (id: string) => void
    clearChatErrors: () => void
}

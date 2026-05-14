"use client"

import { ChatContextInstance } from "@/src/context/ChatContext"
import { useContext } from "react"

export const useChat = () => {
  const context = useContext(ChatContextInstance)
  if (!context) {
    throw new Error("useChat phải được sử dụng bên trong <ChatProvider>")
  }
  return context
}


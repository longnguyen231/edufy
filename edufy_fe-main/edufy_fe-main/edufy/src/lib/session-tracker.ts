const SESSION_ID_KEY = "edufy_session_id"
const LAST_ACTIVE_KEY = "edufy_session_last_active"
const IDLE_TIMEOUT_MS = 30 * 60 * 1000 // 30 phút

const isBrowser = () => typeof window !== "undefined" && typeof sessionStorage !== "undefined"

const generateSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `ssn_${Math.random().toString(36).slice(2)}_${Date.now()}`
}

const isExpired = (lastActive: number | null) => {
  if (!lastActive) return true
  return Date.now() - lastActive > IDLE_TIMEOUT_MS
}

const persistSession = (sessionId: string) => {
  if (!isBrowser()) return
  sessionStorage.setItem(SESSION_ID_KEY, sessionId)
  sessionStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()))
}

export const getOrCreateSessionId = (): string | null => {
  if (!isBrowser()) return null
  const currentId = sessionStorage.getItem(SESSION_ID_KEY)
  const lastActiveRaw = sessionStorage.getItem(LAST_ACTIVE_KEY)
  const lastActive = lastActiveRaw ? Number(lastActiveRaw) : null

  if (!currentId || isExpired(lastActive)) {
    const newId = generateSessionId()
    persistSession(newId)
    return newId
  }

  persistSession(currentId)
  return currentId
}

export const buildSessionHeaders = (userId?: string | number | null) => {
  const sessionId = getOrCreateSessionId()
  if (!sessionId) return {}
  const headers: Record<string, string> = {
    "X-Session-Id": sessionId,
  }
  if (userId != null) {
    headers["X-Session-User"] = String(userId)
  }
  return headers
}

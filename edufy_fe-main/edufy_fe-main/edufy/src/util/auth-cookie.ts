const ACCESS_TOKEN_COOKIE_KEY = "edufy_access_token"
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7 // 7 ngày

const buildCookieAttributes = () => {
  const attributes = ["Path=/", "SameSite=Lax"]
  if (typeof window !== "undefined" && typeof window.location !== "undefined") {
    if (window.location.protocol === "https:") {
      attributes.push("Secure")
    }
  }
  return attributes.join("; ")
}

export const persistAccessTokenCookie = (token: string | null, maxAgeSeconds = DEFAULT_MAX_AGE) => {
  if (typeof document === "undefined" || !token) {
    return
  }
  const encoded = encodeURIComponent(token)
  document.cookie = `${ACCESS_TOKEN_COOKIE_KEY}=${encoded}; Max-Age=${Math.max(0, maxAgeSeconds)}; ${buildCookieAttributes()}`
}

export const clearAccessTokenCookie = () => {
  if (typeof document === "undefined") {
    return
  }
  document.cookie = `${ACCESS_TOKEN_COOKIE_KEY}=; Max-Age=0; ${buildCookieAttributes()}`
}

export { ACCESS_TOKEN_COOKIE_KEY }

const splitPathSegments = (raw: string) => raw.split("/").map((segment) => segment.trim()).filter(Boolean)

export const extractTutorIdFromParam = (candidate?: string | null): string => {
  if (!candidate) {
    return ""
  }

  const trimmed = candidate.trim()
  if (!trimmed) {
    return ""
  }

  try {
    const parsedUrl = new URL(trimmed)
    const segments = splitPathSegments(parsedUrl.pathname)
    return segments.pop() ?? ""
  } catch {
    const segments = splitPathSegments(trimmed)
    return segments.pop() ?? trimmed
  }
}

export default extractTutorIdFromParam

import type { Subject } from "./subject"

export interface StudentProfile {
  id: string
  email: string
  username: string
  firstName: string
  lastName: string
  phone: string | null
  avatar: string | null
  dateOfBirth: string | null
}

export interface UpdateStudentProfilePayload {
  firstName: string
  lastName: string
  phone: string | null
  avatar: string | null
  dateOfBirth: string | null
}

export interface PreferencesPayload {
  gradeIds?: string[]
  subjectIds: string[]
}

export interface Preferences {
  subjects: Pick<Subject, "id" | "name">[]
}

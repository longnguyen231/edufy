import type { TutorDirectorySubject } from "./tutor"

export interface FavouriteTutorItem {
    id: string
    username: string | null
    email: string | null
    firstName: string | null
    lastName: string | null
    dateOfBirth: string | null
    phoneNumber: string | null
    address: string | null
    gender: number | null
    description: string | null
    avatar: string | null
    subscriptionBoostWeight: number | null
    score: number | null
    subjects: TutorDirectorySubject[]
}

export interface FavouriteTutorQuery {
    page?: number
    size?: number
    name?: string | null
    subjectId?: string | null
}

export interface FavouriteTutorListResponse {
    items: FavouriteTutorItem[]
    total: number
    page: number
    size: number
}

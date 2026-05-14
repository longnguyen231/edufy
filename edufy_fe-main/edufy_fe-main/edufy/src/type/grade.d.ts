export interface Grade {
  id: string
  name: string
}

export interface GradeDetail extends Grade {
  subjects: {
    id: string
    name: string
    title?: string | null
  }[]
}

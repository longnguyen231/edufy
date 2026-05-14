"use client"

import { useConfirm as useConfirmContext } from "@/src/context/ConfirmContext"

export const useConfirm = () => useConfirmContext()

export default useConfirm

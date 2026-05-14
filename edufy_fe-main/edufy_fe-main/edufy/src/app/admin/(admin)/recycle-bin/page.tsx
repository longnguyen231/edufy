import type { Metadata } from "next"
import RecycleBinPage from "./RecycleBinPage"

export const metadata: Metadata = {
  title: "Recycle Bin | Edufy Admin",
  description: "Xem và khôi phục các bản ghi đã xoá.",
}

export default function Page() {
  return <RecycleBinPage />
}

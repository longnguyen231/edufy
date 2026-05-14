import type { Metadata } from "next"

import FeedbackPageView from "./FeedbackPageView"

export const metadata: Metadata = {
  title: "Quản lý feedback | Edufy Admin",
  description: "Theo dõi phản hồi của học viên cho gia sư",
}

const AdminFeedbackPage = () => {
  return <FeedbackPageView />
}

export default AdminFeedbackPage

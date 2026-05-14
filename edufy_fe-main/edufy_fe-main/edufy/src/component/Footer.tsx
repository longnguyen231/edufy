import { BookOpen, Facebook, GraduationCap, Instagram, Linkedin, Mail, MapPin, Phone, Sparkles, Users } from "lucide-react"
import Link from "next/link"

const highlightItems = [
  {
    icon: Sparkles,
    title: "Lộ trình học thông minh",
    description: "Thiết kế riêng theo mục tiêu và thời gian biểu của từng học viên.",
  },
  {
    icon: BookOpen,
    title: "Tài nguyên chọn lọc",
    description: "Kho bài giảng, tài liệu và đề cương được cập nhật định kỳ mỗi tuần.",
  },
  {
    icon: Users,
    title: "Gia sư đồng hành",
    description: "Đội ngũ được kiểm duyệt giúp bạn theo sát tiến độ và truyền cảm hứng.",
  },
]

const footerLinks = [
  {
    title: "Giải pháp",
    links: [
      { label: "Tìm gia sư", href: "/book" },
      { label: "Trở thành gia sư", href: "/apply/register" },
      { label: "Lịch học thông minh", href: "/features/smart-schedule" },
      { label: "Ứng dụng di động", href: "/app" },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { label: "Câu hỏi thường gặp", href: "/faq" },
      { label: "Tài liệu hướng dẫn", href: "/docs" },
      { label: "Chính sách bảo mật", href: "/privacy" },
      { label: "Điều khoản sử dụng", href: "/terms" },
    ],
  },
  {
    title: "Nguồn lực",
    links: [
      { label: "Blog giáo dục", href: "/blog" },
      { label: "Sự kiện", href: "/events" },
      { label: "Chương trình ưu đãi", href: "/promotion" },
      { label: "Liên hệ hợp tác", href: "/partners" },
    ],
  },
]

const socialLinks = [
  { icon: Facebook, href: "https://facebook.com", label: "Facebook" },
  { icon: Instagram, href: "https://instagram.com", label: "Instagram" },
  { icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn" },
]

const Footer = () => {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#020617] to-black text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(234,88,12,0.22),transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(251,146,60,0.2),transparent_58%)]" />
      <div className="absolute -bottom-36 -left-24 h-72 w-72 rounded-full bg-[#ea580c]/35 blur-[140px] opacity-80" />
      <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#fb923c]/30 blur-[160px] opacity-70" />

      <div className="relative container mx-auto px-4 py-20">
        <div className="grid gap-16 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-white/75 shadow-lg shadow-black/30 backdrop-blur">
              Edufy Newsletter
            </span>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">Đừng bỏ lỡ những bí quyết học tập mới nhất</h2>
            <p className="max-w-xl text-sm text-white/70">
              Khám phá những chương trình học nổi bật, lịch khai giảng và ưu đãi dành riêng cho cộng đồng học viên của Edufy.
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              {highlightItems.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="h-full rounded-2xl border border-white/15 bg-white/5 p-5 text-left shadow-lg shadow-black/40 backdrop-blur-xl transition-transform hover:-translate-y-1 hover:shadow-black/50 cursor-pointer"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-2 text-xs text-white/65">{item.description}</p>
                  </div>
                )
              })}
            </div>

            <div className="grid gap-6 text-sm text-white/80 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white shadow-inner">
                  <Phone className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">Hotline hỗ trợ</p>
                  <p>1900 636 939</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white shadow-inner">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">Email</p>
                  <p>support@edufy.vn</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white shadow-inner">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">Văn phòng</p>
                  <p>Quận 1, TP. Hồ Chí Minh</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-10 rounded-3xl border border-white/10 bg-white/5 p-10 backdrop-blur-xl shadow-lg shadow-black/40">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="text-2xl font-bold text-primary">Edufy</span>
              </div>
              <p className="mt-4 text-sm text-white/70">
                Nền tảng kết nối gia sư và học viên với hệ sinh thái học tập toàn diện. Chúng tôi tin rằng tri thức nên được lan tỏa bằng sự thấu hiểu và tận tâm.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-3">
              {footerLinks.map((group) => (
                <div key={group.title} className="space-y-4 text-sm">
                  <p className="font-semibold text-white">{group.title}</p>
                  <ul className="space-y-3 text-white/70">
                    {group.links.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className="transition-colors text-white/70 hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-white/70">Kết nối với chúng tôi</p>
              <div className="flex gap-3">
                {socialLinks.map((social) => {
                  const Icon = social.icon
                  return (
                    <Link
                      key={social.label}
                      href={social.href}
                      aria-label={social.label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-transform hover:-translate-y-1 hover:bg-white/20"
                    >
                      <Icon className="h-4 w-4" />
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-white/10 pt-8 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Edufy. Đã đăng ký bản quyền.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="transition-colors hover:text-primary">
              Chính sách bảo mật
            </Link>
            <Link href="/terms" className="transition-colors hover:text-primary">
              Điều khoản sử dụng
            </Link>
            <Link href="/contact" className="transition-colors hover:text-primary">
              Liên hệ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer

import Link from "next/link"
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  GraduationCap,
  Heart,
  HeartHandshake,
  Lightbulb,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react"

import Header from "@/src/component/Header"
import Footer from "@/src/component/Footer"

const highlights = [
  {
    icon: Users,
    label: "Học viên đã kết nối",
    value: "30.000+",
    description: "Phủ khắp 63 tỉnh thành",
  },
  {
    icon: GraduationCap,
    label: "Gia sư được chọn",
    value: "1.800+",
    description: "Được kiểm duyệt 3 vòng",
  },
  {
    icon: BookOpen,
    label: "Môn học & kỹ năng",
    value: "70+",
    description: "Học thuật & kỹ năng mềm",
  },
  {
    icon: Heart,
    label: "Mức độ hài lòng",
    value: "97%",
    description: "Đánh giá sau mỗi buổi",
  },
]

const coreValues = [
  {
    title: "Tận tâm",
    description:
      "Luôn đặt lợi ích học viên ở vị trí trung tâm, đồng hành đến khi đạt mục tiêu học tập mong muốn.",
  },
  {
    title: "Minh bạch",
    description:
      "Thông tin gia sư, lộ trình học và chi phí được trình bày rõ ràng, cập nhật theo thời gian thực.",
  },
  {
    title: "Đổi mới",
    description:
      "Ứng dụng công nghệ theo dõi tiến độ, báo cáo thông minh và trải nghiệm cá nhân hóa cho từng người học.",
  },
]

const timeline = [
  {
    year: "2018",
    title: "Khởi tạo cộng đồng",
    detail:
      "Edufy được thành lập bởi nhóm cựu sinh viên FPT với mục tiêu kết nối phụ huynh với những gia sư tận tâm.",
  },
  {
    year: "2020",
    title: "Nền tảng số hóa",
    detail:
      "Ra mắt hệ thống quản lý học tập trực tuyến, theo dõi tiến độ và đánh giá chất lượng mỗi buổi học.",
  },
  {
    year: "2022",
    title: "Mở rộng toàn quốc",
    detail:
      "Mạng lưới gia sư phủ khắp 40 tỉnh thành, có mặt ở cả những khu vực vùng sâu vùng xa.",
  },
  {
    year: "2024",
    title: "Cá nhân hóa bằng dữ liệu",
    detail:
      "Tối ưu hoá trải nghiệm học tập bằng AI gợi ý lộ trình, giúp học viên tăng 30% tốc độ hoàn thành mục tiêu.",
  },
]

const leadership = [
  {
    name: "Nguyễn Khánh Linh",
    role: "CEO & Co-founder",
    focus: "Chiến lược tăng trưởng",
  },
  {
    name: "Trần Đức Hiếu",
    role: "CTO",
    focus: "Công nghệ & sản phẩm",
  },
  {
    name: "Phạm Hồng Vân",
    role: "Head of Academics",
    focus: "Đảm bảo chất lượng gia sư",
  },
  {
    name: "Lê Hải Long",
    role: "Head of Customer Success",
    focus: "Trải nghiệm phụ huynh & học viên",
  },
]

const socialImpact = [
  {
    title: "Học bổng Cánh Én",
    description: "Trao 150 suất học bổng mỗi năm cho học sinh khó khăn tại vùng núi phía Bắc.",
  },
  {
    title: "Lớp học cộng đồng",
    description:
      "Kết hợp cùng các tổ chức phi lợi nhuận tổ chức lớp học STEM miễn phí vào cuối tuần cho thiếu nhi.",
  },
  {
    title: "Gia sư thiện nguyện",
    description: "Mỗi gia sư Edufy dành ít nhất 12 giờ/năm để dạy miễn phí cho học viên đặc biệt.",
  },
]

const AboutPage = () => {
  return (
    <>
      <Header />
      <main className="bg-[#fff7ed] text-slate-900">
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#fff9f3] to-[#ffe6cc]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,180,71,0.12),transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,_rgba(255,122,122,0.15),transparent_65%)]" />
          <div className="relative z-[1] container mx-auto flex flex-col gap-10 px-4 py-20 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-6 lg:max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
                <Sparkles className="h-4 w-4" />
                Về Edufy
              </p>
              <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Hành trình kiến tạo trải nghiệm học tập cá nhân hóa cho mỗi gia đình Việt
              </h1>
              <p className="text-base text-slate-600 sm:text-lg">
                Từ một cộng đồng gia sư nhỏ, Edufy trở thành nền tảng học tập đáng tin cậy nhờ sự kết hợp giữa công nghệ, đội ngũ chuyên gia học thuật và mạng lưới gia sư tận tâm.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:bg-primary/90"
                  href="/contact"
                >
                  Trò chuyện với chúng tôi
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
                  href="#values"
                >
                  Giá trị cốt lõi
                </Link>
              </div>
            </div>
            <div className="grid w-full gap-4 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_28px_60px_-30px_rgba(255,255,255,0.9)] backdrop-blur-xl sm:grid-cols-2 lg:max-w-lg">
              {highlights.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-2 rounded-2xl border border-dashed border-orange-200/70 bg-white/90 p-5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-orange-500">
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </div>
                  <p className="text-3xl font-bold text-slate-900">{item.value}</p>
                  <p className="text-xs text-slate-500">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto grid gap-8 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Câu chuyện thương hiệu</p>
            <h2 className="text-3xl font-semibold text-slate-900">Giải bài toán tìm gia sư minh bạch và hiệu quả</h2>
            <p className="text-sm text-slate-600">
              Edufy ra đời khi nhóm sáng lập nhận ra phụ huynh phải tự mình dò hỏi, không có thông tin rõ ràng về chất lượng gia sư. Chúng tôi xây dựng quy trình tuyển chọn chặt chẽ, kết hợp dữ liệu học tập để đảm bảo mỗi học viên đều có người thầy phù hợp.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
                <p className="text-sm font-semibold text-orange-600">Sứ mệnh</p>
                <p className="mt-2 text-sm text-slate-600">Mang lại trải nghiệm học tập chuẩn quốc tế thông qua mạng lưới gia sư tận tâm và công nghệ đo lường tiến bộ.</p>
              </div>
              <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
                <p className="text-sm font-semibold text-orange-600">Tầm nhìn</p>
                <p className="mt-2 text-sm text-slate-600">Trở thành nền tảng gia sư hàng đầu Đông Nam Á về chất lượng và niềm tin phụ huynh.</p>
              </div>
            </div>
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-sm text-primary">
              "Chúng tôi tin rằng khi giáo viên, phụ huynh và công nghệ phối hợp nhịp nhàng thì hành trình học tập sẽ luôn đầy cảm hứng."
            </div>
          </div>
          <div className="space-y-6 rounded-3xl border border-white/50 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <div className="flex items-center gap-3 text-primary">
              <HeartHandshake className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Mốc phát triển</span>
            </div>
            <div className="space-y-4">
              {timeline.map((event) => (
                <div key={event.year} className="rounded-2xl border border-dashed border-slate-100/80 bg-slate-50/80 p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">{event.year}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{event.title}</p>
                  <p className="text-sm text-slate-600">{event.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="values" className="container mx-auto grid gap-8 px-4 pb-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <div className="flex items-center gap-3 text-primary">
              <Lightbulb className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-[0.35em]">Giá trị cốt lõi</span>
            </div>
            <div className="grid gap-4">
              {coreValues.map((value) => (
                <div key={value.title} className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-5">
                  <p className="text-sm font-semibold text-orange-600">{value.title}</p>
                  <p className="mt-2 text-sm text-slate-600">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <div className="flex items-center gap-3 text-primary">
              <Briefcase className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Đội ngũ dẫn dắt</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {leadership.map((leader) => (
                <div key={leader.name} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                  <p className="text-base font-semibold text-slate-900">{leader.name}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{leader.role}</p>
                  <p className="mt-3 text-sm text-slate-600">{leader.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto grid gap-8 px-4 pb-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <div className="flex items-center gap-3 text-primary">
              <Award className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Tác động xã hội</span>
            </div>
            <div className="grid gap-4">
              {socialImpact.map((impact) => (
                <div key={impact.title} className="rounded-2xl border border-dashed border-slate-100/80 bg-slate-50/80 p-5">
                  <p className="text-sm font-semibold text-slate-900">{impact.title}</p>
                  <p className="text-sm text-slate-600">{impact.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(255,255,255,0.85)]">
            <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-6 text-sm text-slate-600">
              <p>
                "Edufy không chỉ chú trọng vào kết quả học tập mà còn gìn giữ những giá trị nhân văn. Chúng tôi tin một xã hội tốt đẹp bắt đầu bằng giáo dục đáng tin cậy và sự sẻ chia."
              </p>
            </div>
            <div className="space-y-4 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Văn phòng chính: Tầng 10, 45 Nguyễn Khánh Toàn, Cầu Giấy, Hà Nội
              </p>
              <p className="flex items-center gap-2">
                <HeartHandshake className="h-4 w-4 text-primary" />
                Đối tác chiến lược: FPT Education, FUNiX, các CLB học thuật tại 25 trường THPT
              </p>
            </div>
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-sm text-primary">
              Hãy kết nối để cùng chúng tôi viết tiếp những câu chuyện học tập truyền cảm hứng.
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 pb-24">
          <div className="rounded-3xl border border-primary/20 bg-gradient-to-r from-primary to-orange-500 p-10 text-center text-primary-foreground shadow-[0_40px_90px_-50px_rgba(255,122,122,0.8)]">
            <p className="text-sm font-semibold uppercase tracking-[0.35em]">Sẵn sàng đồng hành</p>
            <h3 className="mt-4 text-3xl font-bold">Cùng Edufy nâng chuẩn học tập cho gia đình bạn</h3>
            <p className="mt-3 text-sm text-primary-foreground/90">
              Đặt lịch tư vấn miễn phí, nhận đề xuất gia sư phù hợp nhất, minh bạch về lộ trình và chi phí ngay từ đầu.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary shadow-lg"
              >
                Gửi yêu cầu tư vấn
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tutor"
                className="inline-flex items-center gap-2 rounded-full border border-white/70 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Khám phá gia sư nổi bật
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default AboutPage

"use client";

import { useEffect, useState, type FormEvent } from "react";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import type { SessionCreatePayload } from "@/src/type/admin/session";

interface SessionDraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SessionCreatePayload) => Promise<void> | void;
  isSubmitting?: boolean;
}

const SessionDraftModal = ({ isOpen, onClose, onSubmit, isSubmitting }: SessionDraftModalProps) => {
  const [formState, setFormState] = useState({
    subject: "",
    grade: "",
    startsAt: "",
    durationMinutes: 60,
    tutorId: "",
    studentId: "",
    lessonFee: "",
    platform: "ZOOM",
    note: "",
  });

  useEffect(() => {
    if (isOpen) {
      setFormState({
        subject: "",
        grade: "",
        startsAt: "",
        durationMinutes: 60,
        tutorId: "",
        studentId: "",
        lessonFee: "",
        platform: "ZOOM",
        note: "",
      });
    }
  }, [isOpen]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formState.subject.trim() || !formState.tutorId.trim() || !formState.studentId.trim() || !formState.startsAt) {
      return;
    }
    const payload: SessionCreatePayload = {
      subject: formState.subject.trim(),
      grade: formState.grade.trim() || null,
      startsAt: new Date(formState.startsAt).toISOString(),
      durationMinutes: Number(formState.durationMinutes),
      tutorId: formState.tutorId.trim(),
      studentId: formState.studentId.trim(),
      lessonFee: Number(formState.lessonFee),
      platform: formState.platform,
      note: formState.note.trim() || undefined,
    };
    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-3xl rounded-3xl bg-white shadow-xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Tạo buổi học thủ công</h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Điền thông tin để admin chủ động book lịch học giữa gia sư và học viên.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Môn học *</label>
            <input
              name="subject"
              value={formState.subject}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Ví dụ: Toán 12"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Khối/Trình độ</label>
            <input
              name="grade"
              value={formState.grade}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Ví dụ: Lớp 12"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Tutor ID *</label>
            <input
              name="tutorId"
              value={formState.tutorId}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Nhập ID gia sư"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Student ID *</label>
            <input
              name="studentId"
              value={formState.studentId}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Nhập ID học viên"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Thời gian bắt đầu *</label>
            <input
              type="datetime-local"
              name="startsAt"
              value={formState.startsAt}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Thời lượng (phút)</label>
            <input
              type="number"
              name="durationMinutes"
              min={15}
              step={15}
              value={formState.durationMinutes}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Học phí/buổi (VND) *</label>
            <input
              name="lessonFee"
              value={formState.lessonFee}
              onChange={handleChange}
              type="number"
              min={0}
              step={1000}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600">Nền tảng</label>
            <select
              name="platform"
              value={formState.platform}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            >
              <option value="ZOOM">Zoom</option>
              <option value="GOOGLE_MEET">Google Meet</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-sm font-medium text-slate-600">Ghi chú</label>
            <textarea
              name="note"
              value={formState.note}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Thông tin bổ sung cho buổi học (địa chỉ meeting, yêu cầu đặc biệt...)"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-gray-300 hover:text-slate-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
            disabled={isSubmitting}
          >
            Hủy
          </button>
          <Button variant="primary" disabled={isSubmitting}>
            {isSubmitting ? "Đang tạo..." : "Tạo buổi học"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionDraftModal;

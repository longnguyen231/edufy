"use client";

import { useEffect, useState, type FormEvent } from "react";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import type { SessionReschedulePayload } from "@/src/type/admin/session";

interface SessionRescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SessionReschedulePayload) => Promise<void> | void;
  defaultStartsAt?: string;
  defaultDuration?: number;
  isSubmitting?: boolean;
}

const SessionRescheduleModal = ({
  isOpen,
  onClose,
  onSubmit,
  defaultStartsAt,
  defaultDuration = 60,
  isSubmitting,
}: SessionRescheduleModalProps) => {
  const [startsAt, setStartsAt] = useState("");
  const [duration, setDuration] = useState(defaultDuration);
  const [note, setNote] = useState("");
  const [notifyTutor, setNotifyTutor] = useState(true);
  const [notifyStudent, setNotifyStudent] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setStartsAt(defaultStartsAt ? defaultStartsAt.substring(0, 16) : "");
      setDuration(defaultDuration);
      setNote("");
      setNotifyTutor(true);
      setNotifyStudent(true);
    }
  }, [isOpen, defaultStartsAt, defaultDuration]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!startsAt) {
      return;
    }
    onSubmit({
      startsAt: new Date(startsAt).toISOString(),
      durationMinutes: Number(duration),
      reason: note.trim() || undefined,
      notifyParticipants: notifyTutor || notifyStudent,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-xl rounded-3xl bg-white shadow-xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Đổi lịch buổi học</h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Chọn thời gian mới và thông báo cho các bên liên quan.
          </p>
        </div>
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Thời gian bắt đầu *</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className="h-12 rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Thời lượng (phút) *</label>
            <input
              type="number"
              min={15}
              step={15}
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
              className="h-12 rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Ghi chú cho gia sư / học viên</label>
            <textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Ví dụ: Gia sư có lịch bận đột xuất, buổi học dời sang ngày mai..."
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={notifyTutor}
                onChange={(event) => setNotifyTutor(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Gửi thông báo cho gia sư
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={notifyStudent}
                onChange={(event) => setNotifyStudent(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Gửi thông báo cho học viên
            </label>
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
            {isSubmitting ? "Đang cập nhật..." : "Xác nhận đổi lịch"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionRescheduleModal;

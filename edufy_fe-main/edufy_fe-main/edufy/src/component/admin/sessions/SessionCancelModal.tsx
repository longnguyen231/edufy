"use client";

import { useEffect, useState, type FormEvent } from "react";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import type { SessionCancelPayload } from "@/src/type/admin/session";

interface SessionCancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SessionCancelPayload) => Promise<void> | void;
  isSubmitting?: boolean;
}

const cancelReasons = [
  "Gia sư không thể tham gia",
  "Học viên yêu cầu hủy",
  "Không liên lạc được",
  "Vấn đề kỹ thuật",
  "Nguyên nhân khác",
];

const SessionCancelModal = ({ isOpen, onClose, onSubmit, isSubmitting }: SessionCancelModalProps) => {
  const [reason, setReason] = useState(cancelReasons[0]);
  const [notes, setNotes] = useState("");
  const [shouldRefund, setShouldRefund] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason(cancelReasons[0]);
      setNotes("");
      setShouldRefund(false);
    }
  }, [isOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      reason,
      refund: shouldRefund,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-lg rounded-3xl bg-white shadow-xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Hủy buổi học</h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Hãy ghi rõ lý do hủy để thông báo cho học viên và gia sư.
          </p>
        </div>
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Lý do hủy *</label>
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="h-12 rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            >
              {cancelReasons.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Ghi chú cho hệ thống</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Ví dụ: Học viên bận thi giữa kỳ, yêu cầu hoàn tiền đầy đủ..."
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={shouldRefund}
              onChange={(event) => setShouldRefund(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
            />
            Đồng thời tạo yêu cầu hoàn tiền cho học viên
          </label>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-gray-300 hover:text-slate-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
            disabled={isSubmitting}
          >
            Đóng
          </button>
          <Button variant="outline" className="border-error-400 text-error-600 hover:border-error-500 hover:text-error-700" disabled={isSubmitting}>
            {isSubmitting ? "Đang hủy..." : "Xác nhận hủy"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionCancelModal;

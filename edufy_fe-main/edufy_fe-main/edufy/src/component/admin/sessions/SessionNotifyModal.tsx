"use client";

import { useEffect, useState, type FormEvent } from "react";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import type { SessionNotifyPayload } from "@/src/type/admin/session";

interface SessionNotifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SessionNotifyPayload) => Promise<void> | void;
  isSubmitting?: boolean;
}

const SessionNotifyModal = ({ isOpen, onClose, onSubmit, isSubmitting }: SessionNotifyModalProps) => {
  const [channel, setChannel] = useState<SessionNotifyPayload["channel"]>("EMAIL");
  const [message, setMessage] = useState("");
  const [sendToTutor, setSendToTutor] = useState(true);
  const [sendToStudent, setSendToStudent] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setChannel("EMAIL");
      setMessage("");
      setSendToTutor(true);
      setSendToStudent(true);
    }
  }, [isOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) {
      return;
    }
    onSubmit({
      channel,
      message: message.trim(),
      sendToTutor,
      sendToStudent,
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
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Gửi thông báo</h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">Liên hệ nhanh tới học viên hoặc gia sư.</p>
        </div>
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Kênh gửi *</label>
            <div className="flex gap-3">
              {(["EMAIL", "SMS"] as SessionNotifyPayload["channel"][]).map((value) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    channel === value
                      ? "border-brand-500 bg-brand-50 text-brand-600 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-200"
                      : "border-gray-200 text-slate-500 hover:border-brand-300 hover:text-brand-500 dark:border-white/10 dark:text-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="notify-channel"
                    value={value}
                    checked={channel === value}
                    onChange={() => setChannel(value)}
                    className="h-4 w-4 text-brand-500 focus:ring-brand-500"
                  />
                  <span>{value === "EMAIL" ? "Email" : "SMS"}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-600">Nội dung *</label>
            <textarea
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Ví dụ: Nhắc lịch học lúc 19h tối nay..."
              required
            />
          </div>
          <div className="flex flex-col gap-2 text-sm text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendToTutor}
                onChange={(event) => setSendToTutor(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Gửi tới gia sư
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendToStudent}
                onChange={(event) => setSendToStudent(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Gửi tới học viên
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
            Đóng
          </button>
          <Button variant="primary" disabled={isSubmitting || (!sendToTutor && !sendToStudent)}>
            {isSubmitting ? "Đang gửi..." : "Gửi thông báo"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionNotifyModal;

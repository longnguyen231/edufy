"use client";

import { useState } from "react";

import SessionDraftModal from "@/src/component/admin/sessions/SessionDraftModal";
import SessionDetailDrawer from "@/src/component/admin/sessions/SessionDetailDrawer";
import SessionStatusChart from "@/src/component/admin/sessions/SessionStatusChart";
import SessionSummaryCards from "@/src/component/admin/sessions/SessionSummaryCards";
import SessionTable from "@/src/component/admin/sessions/SessionTable";
import { useCreateSession, useSessionMetrics } from "@/src/hook/admin/useSessions";
import { useAuth } from "@/src/hook/useAuth";
import { resolveAdminScope } from "@/src/util/admin-access";

const SessionsPageView = () => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const { user } = useAuth();
  const adminScope = resolveAdminScope(user);
  const isScheduleScope = adminScope === "schedule";

  const { data: metrics, isLoading: metricsLoading } = useSessionMetrics();
  const createSessionMutation = useCreateSession();

  const handleSelectSession = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-6">
      <SessionSummaryCards metrics={metrics} isLoading={metricsLoading} />
      {isScheduleScope && <SessionStatusChart metrics={metrics} isLoading={metricsLoading} />}
      <SessionTable
        onSelectSession={handleSelectSession}
        onCreateSession={() => setCreateOpen(true)}
      />
      <SessionDraftModal
        isOpen={isCreateOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (payload) => {
          await createSessionMutation.mutateAsync(payload);
          setCreateOpen(false);
        }}
        isSubmitting={createSessionMutation.isPending}
      />
      <SessionDetailDrawer
        sessionId={selectedSessionId}
        isOpen={isDetailOpen}
        onClose={() => setDetailOpen(false)}
      />
    </div>
  );
};

export default SessionsPageView;

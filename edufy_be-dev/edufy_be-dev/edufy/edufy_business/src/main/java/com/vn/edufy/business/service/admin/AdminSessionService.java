package com.vn.edufy.business.service.admin;

import com.vn.edufy.business.dto.admin.*;
import com.vn.edufy.business.dto.admin.AdminSessionDTO;
import com.vn.edufy.business.dto.admin.command.AdminSessionNoteCommandDTO;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import org.springframework.data.domain.Page;
import java.util.List;

public interface AdminSessionService {
    Page<AdminSessionSummaryDTO> searchSessions(AdminSessionSearchCriteriaDTO criteria, Integer page, Integer size, String sort);
    AdminSessionDetail getSessionDetail(String sessionId);
    List<SessionTimelineEventDTO> getSessionTimeline(String sessionId);
    AdminSessionDTO getSessionMetrics();
    void updateSessionStatus(SessionStatusUpdateDomainCommandDTO command);
    AdminSessionNoteDTO addSessionNote(String sessionId, AdminSessionNoteCommandDTO command);
    List<AdminSessionNoteDTO> getSessionNotes(String sessionId);
    void deleteSessionNote(String noteId);
    byte[] exportSessions(AdminSessionSearchCriteriaDTO criteria, Integer page, Integer size, String sort);
}

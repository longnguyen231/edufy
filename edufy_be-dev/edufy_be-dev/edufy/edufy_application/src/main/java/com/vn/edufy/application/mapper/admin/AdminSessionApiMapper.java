//package com.vn.edufy.application.mapper.admin;
//
//import com.vn.edufy.application.dto.admin.AdminSessionDetailDTO;
//import com.vn.edufy.application.dto.admin.AdminSessionNoteDTO;
//import com.vn.edufy.application.dto.admin.AdminSessionSummaryDTO;
//import com.vn.edufy.application.dto.admin.AdminSessionMetricsDTO;
//import com.vn.edufy.application.dto.admin.SessionTimelineEventDTO;
//import com.vn.edufy.application.dto.admin.command.AdminSessionNoteCommandDTO;
//import org.mapstruct.Mapper;
//import org.mapstruct.ReportingPolicy;
//
//@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
//public interface AdminSessionApiMapper {
//    AdminSessionSummaryDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionSummaryDTO source);
//    AdminSessionDetailDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionDetailDTO source);
//    AdminSessionNoteDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionNoteDTO source);
//    SessionTimelineEventDTO toTimelineEvent(com.vn.edufy.business.dto.admin.SessionTimelineEventDTO source);
//    AdminSessionMetricsDTO toMetrics(com.vn.edufy.business.dto.admin.AdminSessionMetricsDTO source);
//    com.vn.edufy.business.dto.admin.command.AdminSessionNoteCommandDTO toBiz(AdminSessionNoteCommandDTO source);
//}

package com.vn.edufy.application.mapper.admin;

import com.vn.edufy.application.dto.admin.*;
import com.vn.edufy.application.dto.admin.AdminSessionDetailDTO;
import com.vn.edufy.application.dto.attachment.AttachmentResponse;
import com.vn.edufy.business.dto.admin.AdminSessionDTO;
import com.vn.edufy.business.dto.admin.command.AdminSessionNoteCommandDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

import java.time.Instant;
import java.time.LocalDateTime;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface AdminSessionApiMapper {

    AdminSessionSummaryDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionSummaryDTO source);
    AdminSessionDetailDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionDetail source);
    AdminSessionNoteDTO toApi(com.vn.edufy.business.dto.admin.AdminSessionNoteDTO source);
    SessionTimelineEventDTO toTimelineEvent(com.vn.edufy.business.dto.admin.SessionTimelineEventDTO source);
    AdminSessionMetricsDTO toMetrics(AdminSessionDTO source);
    AdminSessionNoteCommandDTO toBiz(com.vn.edufy.application.dto.admin.command.AdminSessionNoteCommandDTO source);
    AttachmentResponse toApi(com.vn.edufy.business.domain.Attachment attachment);


    default Instant map(LocalDateTime value) {
        if (value == null) return null;
        return value.atZone(DateTimeConstant.VIETNAM_ZONE_ID).toInstant();
    }
}

package com.vn.edufy.application.dto.request.admin.feedback;

import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.OffsetDateTime;

@Getter
@Setter
public class AdminFeedbackSearchRequestDTO {
    private String tutorId;
    private String studentId;
    private String keyword;
    private Double minStar;
    private Double maxStar;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdFrom;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdTo;
}

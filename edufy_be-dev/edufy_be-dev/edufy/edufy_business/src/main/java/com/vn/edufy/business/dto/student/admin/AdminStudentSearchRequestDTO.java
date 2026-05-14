package com.vn.edufy.business.dto.student.admin;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.OffsetDateTime;
import java.util.Set;

@Getter
@Setter
public class AdminStudentSearchRequestDTO {

    @Min(0)
    private Integer page = 0;

    @Min(1)
    @Max(200)
    private Integer size = 20;

    private String sort = "createdDate,desc";
    private String search;
    private Set<StudentAdminStatusDTO> statuses;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdFrom;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdTo;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime lastActiveFrom;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime lastActiveTo;

    private Double minTotalSpent;
    private Double maxTotalSpent;
    private Long minCompletedSessions;
    private Long maxCompletedSessions;
    private Boolean verified;
    private Boolean vip;
    private Boolean highRisk;
    private Boolean locked;
}

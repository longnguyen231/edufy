package com.vn.edufy.application.dto.admin.criteria;

import java.time.LocalDate;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionSearchCriteriaDTO {
    private Integer page;
    private Integer size;
    private String sort;

    private String keyword;
    private Set<String> tutorIds;
    private Set<String> studentIds;
    private Set<String> subjectIds;
    private Set<String> statuses;
    /**
     * Backward compat: old FE sent single paymentStatus; prefer paymentStatuses.
     */
    private String paymentStatus;
    private Set<String> paymentStatuses;
    private LocalDate dateFrom;
    private LocalDate dateTo;
}

package com.vn.edufy.application.dto.admin.criteria;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminOrderSearchCriteriaDTO {
    private Integer page;
    private Integer size;
    private String sort;

    private String keyword;
    private String studentId;
    private Set<String> statuses;
    private String paymentStatus;
    private BigDecimal amountFrom;
    private BigDecimal amountTo;
    private LocalDateTime createdFrom;
    private LocalDateTime createdTo;
}

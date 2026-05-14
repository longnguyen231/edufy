package com.vn.edufy.business.dto.admin.criteria;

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
public class AdminTransactionSearchCriteriaDTO {
    private Integer page;
    private Integer size;
    private String sort;

    private String keyword;
    private Set<String> statuses;
    private String entityType;
    private String entityId;
    private BigDecimal amountFrom;
    private BigDecimal amountTo;
    private LocalDateTime createdFrom;
    private LocalDateTime createdTo;
}

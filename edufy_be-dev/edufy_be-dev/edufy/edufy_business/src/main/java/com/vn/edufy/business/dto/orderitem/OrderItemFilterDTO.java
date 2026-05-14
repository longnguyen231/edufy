package com.vn.edufy.business.dto.orderitem;

import com.vn.edufy.common.enums.orderitem.Status;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;


@Getter
@Setter
public class OrderItemFilterDTO {
    private String sessionId;
    private Status status;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private Instant createdFrom;
    private Instant createdTo;
}

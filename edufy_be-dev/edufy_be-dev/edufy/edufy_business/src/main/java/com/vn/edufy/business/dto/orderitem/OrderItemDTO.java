package com.vn.edufy.business.dto.orderitem;

import com.vn.edufy.common.enums.orderitem.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderItemDTO {
    private String id;
    private String orderId;
    private String sessionId;
    private String sessionName;
    private Status status;
    private BigDecimal price;
    private Instant createdDate;
    private LocalDate sessionDate;
    private LocalTime sessionStartHour;
    private LocalTime sessionEndHour;
    private com.vn.edufy.common.enums.session.Status sessionStatus;
}

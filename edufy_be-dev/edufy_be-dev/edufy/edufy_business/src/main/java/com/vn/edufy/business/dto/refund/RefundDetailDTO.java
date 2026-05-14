package com.vn.edufy.business.dto.refund;

import com.vn.edufy.common.enums.refund.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefundDetailDTO {
    private RefundInfo refund;
    private StudentInfo student;
    private SessionInfo session;
    private OrderItemInfo orderItem;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RefundInfo {
        private String id;
        private String bankName;
        private String accountName;
        private String accountNumber;
        private BigDecimal amount;
        private String reason;
        private Status status;
        private String urlQr;
        private String shortName;
        private String logo;
        private List<String> urls;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StudentInfo {
        private String id;
        private String email;
        private String username;
        private String firstName;
        private String lastName;
        private String avatar;
        private String phone;
        private Instant dateOfBirth;
        private boolean verified;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SessionInfo {
        private String id;
        private String name;
        private LocalDate date;
        private LocalTime startHour;
        private LocalTime endHour;
        private com.vn.edufy.common.enums.session.Status status;
        private BigDecimal price;
        private String subjectId;
        private String tutorId;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OrderItemInfo {
        private String id;
        private com.vn.edufy.common.enums.orderitem.Status status;
        private BigDecimal price;
    }
}

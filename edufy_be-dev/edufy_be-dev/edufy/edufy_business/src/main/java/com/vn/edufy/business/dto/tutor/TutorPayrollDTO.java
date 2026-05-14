package com.vn.edufy.business.dto.tutor;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TutorPayrollDTO {
    private String tutorId;
    private String firstName;
    private String lastName;
    private String avatar;
    private BigDecimal totalAmount;
    private TutorBankAccountDTO bankAccount;
}

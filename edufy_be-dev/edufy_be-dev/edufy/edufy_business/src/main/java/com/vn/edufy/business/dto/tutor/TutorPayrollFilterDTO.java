package com.vn.edufy.business.dto.tutor;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TutorPayrollFilterDTO {
    private Integer month;
    private Integer year;
    private String keyword;
}

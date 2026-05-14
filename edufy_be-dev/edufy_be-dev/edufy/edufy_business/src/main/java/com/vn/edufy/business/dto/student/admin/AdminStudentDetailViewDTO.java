package com.vn.edufy.business.dto.student.admin;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class AdminStudentDetailViewDTO extends AdminStudentSummaryView {
    private StudentMetricsViewDTO metrics;
}

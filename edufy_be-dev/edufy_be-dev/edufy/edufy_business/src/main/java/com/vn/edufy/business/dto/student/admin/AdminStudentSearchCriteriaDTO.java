package com.vn.edufy.business.dto.student.admin;

import com.vn.edufy.business.dto.admin.AdminSearchDTO;
import lombok.Builder;
import lombok.Getter;

import java.util.Collections;
import java.util.Set;

@Getter
@Builder
public class AdminStudentSearchCriteriaDTO {
    @Builder.Default
    private AdminSearchDTO adminCriteria = AdminSearchDTO.empty();
    @Builder.Default
    private Set<StudentAdminStatusDTO> statuses = Collections.emptySet();
    private final Boolean vip;
    private final Boolean highRisk;
    private final Boolean locked;

    public String getKeyword() {
        return adminCriteria.getKeyword();
    }

    public AdminSearchDTO getAdminCriteria() {
        return adminCriteria;
    }
}

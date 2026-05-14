package com.vn.edufy.application.mapper.admin;

import com.vn.edufy.application.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import com.vn.edufy.application.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AdminCriteriaMapper {
    com.vn.edufy.business.dto.admin.criteria.AdminOrderSearchCriteriaDTO toBusiness(AdminOrderSearchCriteriaDTO source);
    com.vn.edufy.business.dto.admin.criteria.AdminSessionSearchCriteriaDTO toBusiness(AdminSessionSearchCriteriaDTO source);
}

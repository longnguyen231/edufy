package com.vn.edufy.business.mapper;

import com.vn.edufy.business.dto.admin.AdminSessionDetail;
import com.vn.edufy.business.dto.admin.AdminSessionSummaryDTO;
import com.vn.edufy.business.repository.admin.model.AdminSessionDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminSessionReadModel;
import org.mapstruct.Mapper;

import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface AdminSessionReadMapper {
    @Mapping(target = "allowedActions", ignore = true)
    AdminSessionSummaryDTO toSummary(AdminSessionReadModel model);
    AdminSessionDetail toDetail(AdminSessionDetailReadModel model);
}

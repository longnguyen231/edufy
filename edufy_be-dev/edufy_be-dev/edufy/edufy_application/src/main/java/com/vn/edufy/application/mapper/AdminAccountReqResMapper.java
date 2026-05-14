package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.adminaccount.AdminAccountSearchRequestDTO;
import com.vn.edufy.application.dto.request.adminaccount.CreateAdminAccountRequestDTO;
import com.vn.edufy.application.dto.request.adminaccount.UpdateAdminAccountRequestDTO;
import com.vn.edufy.application.dto.response.adminaccount.AdminAccountMetricsResponseDTO;
import com.vn.edufy.application.dto.response.adminaccount.AdminAccountResponseDTO;
import com.vn.edufy.business.dto.adminaccount.*;
import com.vn.edufy.business.dto.adminaccount.AdminAccountSearchCriteriaDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface AdminAccountReqResMapper {

    CreateAdminAccountCommandDTO toCreateCommand(CreateAdminAccountRequestDTO request);

    @Mapping(target = "id", source = "id")
    UpdateAdminAccountCommandDTO toUpdateCommand(String id, UpdateAdminAccountRequestDTO request);

    AdminAccountResponseDTO toResponse(AdminAccountDTO dto);

    AdminAccountSearchCriteriaDTO toSearchCriteria(AdminAccountSearchRequestDTO request);

    AdminAccountMetricsResponseDTO toMetricsResponse(AdminAccountMetricsDTO metrics);
}

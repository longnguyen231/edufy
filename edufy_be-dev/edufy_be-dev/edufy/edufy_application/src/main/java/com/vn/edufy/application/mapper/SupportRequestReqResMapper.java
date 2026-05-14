package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.support.CreateSupportRequestDTO;
import com.vn.edufy.application.dto.response.support.SupportRequestResponse;
import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.business.dto.support.SupportRequestDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SupportRequestReqResMapper {
    SupportRequest from(CreateSupportRequestDTO dto);
    SupportRequestResponse toResponse(SupportRequestDTO dto);
}

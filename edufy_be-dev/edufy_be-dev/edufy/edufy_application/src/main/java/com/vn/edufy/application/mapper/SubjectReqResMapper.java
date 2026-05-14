package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.subject.CreateSubjectRequestDTO;
import com.vn.edufy.application.dto.request.subject.UpdateSubjectRequestDTO;
import com.vn.edufy.application.dto.response.subject.SubjectResponseDTO;
import com.vn.edufy.business.domain.Subject;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SubjectReqResMapper {
    Subject from(CreateSubjectRequestDTO request);
    Subject fromUpdate(UpdateSubjectRequestDTO request);
    SubjectResponseDTO to(Subject subject);
}

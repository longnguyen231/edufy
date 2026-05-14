package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.tutor.TutorApplicationRequestDTO;
import com.vn.edufy.application.dto.request.tutor.EditTutorRequestDTO;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.dto.tutor.TutorProfileDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface TutorReqResMapper {
    TutorProfileDTO from(Tutor tutor);
    TutorApplication to(TutorApplicationRequestDTO request);
    TutorProfileDTO toDomain(EditTutorRequestDTO request);
}

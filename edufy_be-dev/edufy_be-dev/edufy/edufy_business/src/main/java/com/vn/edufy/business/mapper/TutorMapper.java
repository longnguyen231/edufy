package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.tutor.TutorDTO;
import com.vn.edufy.business.dto.tutor.TutorProfileDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface TutorMapper {
    Tutor toTutorByRegister(RegisterDTO dto);
    TutorDTO from(Tutor tutor);
    TutorProfileDTO toTutorProfileDto(Tutor tutor);
}

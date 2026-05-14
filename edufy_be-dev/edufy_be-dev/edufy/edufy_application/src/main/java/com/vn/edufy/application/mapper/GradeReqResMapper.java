package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.grade.CreateGradeRequestDTO;
import com.vn.edufy.application.dto.request.grade.UpdateGradeRequestDTO;
import com.vn.edufy.application.dto.response.grade.GradeResponseDTO;
import com.vn.edufy.application.dto.response.grade.GradeWithSubjectResponseDTO;
import com.vn.edufy.business.domain.Grade;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface GradeReqResMapper {
    Grade from(CreateGradeRequestDTO dto);
    Grade fromUpdate(UpdateGradeRequestDTO dto);
    GradeResponseDTO to(Grade grade);
    GradeWithSubjectResponseDTO toWithSubjects(Grade grade);
}

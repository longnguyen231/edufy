package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.response.grade.GradeAdminResponseDTO;
import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.dto.grade.AdminGradeResponseDTO;
import com.vn.edufy.business.dto.grade.AdminGradeViewDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface AdminGradeReqResMapper {

    @Mapping(target = "id", source = "grade.id")
    @Mapping(target = "name", source = "grade.name")
    @Mapping(target = "subjectCount", source = "subjectCount")
    @Mapping(target = "tutorCount", source = "tutorCount")
    @Mapping(target = "sessionCount", source = "sessionCount")
    GradeAdminResponseDTO toAdminResponse(Grade grade, Long subjectCount, Long tutorCount, Long sessionCount);

    @Mapping(target = "id", source = "grade.id")
    @Mapping(target = "name", source = "grade.name")
    @Mapping(target = "subjectCount", source = "subjectCount")
    @Mapping(target = "tutorCount", source = "tutorCount")
    @Mapping(target = "sessionCount", source = "sessionCount")
    GradeAdminResponseDTO toAdminResponse(AdminGradeViewDTO view);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "name", source = "name")
    @Mapping(target = "subjectCount", source = "subjectCount")
    @Mapping(target = "tutorCount", source = "tutorCount")
    @Mapping(target = "sessionCount", source = "sessionCount")
    GradeAdminResponseDTO toAdminResponse(AdminGradeResponseDTO view);
}

package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.dto.subject.SubjectDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SubjectMapper {
    SubjectDTO from(Subject t);
}

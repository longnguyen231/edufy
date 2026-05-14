package com.vn.edufy.business.mapper;


import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.dto.session.CreateSessionDTO;
import com.vn.edufy.business.dto.session.SessionStudentDTO;
import com.vn.edufy.business.dto.session.SessionTutorDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SessionMapper {
    Session toSessionCreate(CreateSessionDTO createSessionDTO);
    SessionStudentDTO toSessionStudent(Session session);
    SessionTutorDTO toSessionTutor(Session session);
}

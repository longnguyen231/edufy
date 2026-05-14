package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.session.BookSessionRequestDTO;
import com.vn.edufy.application.dto.request.session.CreateSessionRequestDTO;
import com.vn.edufy.application.dto.request.session.StatusSessionRequestDTO;
import com.vn.edufy.business.dto.session.BookSessionDTO;
import com.vn.edufy.business.dto.session.CreateSessionDTO;
import com.vn.edufy.business.dto.session.TutorSessionUpdateDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SessionReqResMapper {
    BookSessionDTO toBookSession(BookSessionRequestDTO  bookSessionRequestDTO);
    CreateSessionDTO toCreateSession(CreateSessionRequestDTO createSessionRequestDTO);
    TutorSessionUpdateDTO toTutorSessionUpdate(StatusSessionRequestDTO statusSessionRequestDTO);
}

package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.feedback.FeedbackCreateRequestDTO;
import com.vn.edufy.application.dto.request.feedback.FeedbackModifyRequestDTO;
import com.vn.edufy.application.dto.response.feedback.CreateFeedbackResponseDTO;
import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.business.dto.feedback.FeedbackCreateDTO;
import com.vn.edufy.business.dto.feedback.FeedbackModifyDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface FeedbackReqResMapper {
    FeedbackCreateDTO fromCreate(FeedbackCreateRequestDTO feedbackRequestDTO);
    FeedbackModifyDTO fromModify(FeedbackModifyRequestDTO feedbackRequestDTO);
    CreateFeedbackResponseDTO to(Feedback feedback);
}

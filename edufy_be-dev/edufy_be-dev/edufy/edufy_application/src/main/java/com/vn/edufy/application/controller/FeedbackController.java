package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.feedback.FeedbackCreateRequestDTO;
import com.vn.edufy.application.dto.request.feedback.FeedbackModifyRequestDTO;
import com.vn.edufy.application.dto.response.feedback.CreateFeedbackResponseDTO;
import com.vn.edufy.application.mapper.FeedbackReqResMapper;
import com.vn.edufy.business.dto.feedback.FeedbackAvgDTO;
import com.vn.edufy.business.dto.feedback.FeedbackDTO;
import com.vn.edufy.business.dto.feedback.FeedbackSearchDTO;
import com.vn.edufy.business.service.FeedbackService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/feedbacks")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;
    private final FeedbackReqResMapper feedbackReqResMapper;

    @PostMapping("/{sessionId}")
    public BaseResponse<CreateFeedbackResponseDTO> createFeedbackForSession(@PathVariable String sessionId, @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId, @RequestBody FeedbackCreateRequestDTO feedbackRequestDTO) {
        var createdFeedback = feedbackService.createFeedbackForTutor(feedbackReqResMapper.fromCreate(feedbackRequestDTO), sessionId, sessionHeaderId);
        var responseDTO = feedbackReqResMapper.to(createdFeedback);
        return BaseResponse.success(responseDTO);
    }

    @GetMapping("/{sessionId}")
    public BaseResponse<FeedbackDTO> getFeedbackBySession(@PathVariable String sessionId) {
        return BaseResponse.success(feedbackService.getFeedbackBySessionId(sessionId));
    }

    @GetMapping
    public BaseResponse<List<FeedbackDTO>> getFeedbacks(@ModelAttribute FeedbackSearchDTO feedbackSearchDTO) {
        return BaseResponse.success(feedbackService.getFeedbackByTutorId(feedbackSearchDTO));
    }

    @GetMapping("/average/{tutorId}")
    public BaseResponse<FeedbackAvgDTO> getFeedbackAverage(@PathVariable String tutorId) {
        return BaseResponse.success(feedbackService.getFeedbackAverage(tutorId));
    }

    @PutMapping
    public BaseResponse<CreateFeedbackResponseDTO> updateFeedback(@RequestBody FeedbackModifyRequestDTO feedbackRequestDTO, @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId) {
        var createdFeedback = feedbackService.modifyFeedbackForTutor(feedbackReqResMapper.fromModify(feedbackRequestDTO), sessionHeaderId);
        var responseDTO = feedbackReqResMapper.to(createdFeedback);
        return BaseResponse.success(responseDTO);
    }

    @DeleteMapping("/{feedbackId}")
    public BaseResponse<Void> deleteFeedback(@PathVariable String feedbackId) {
        feedbackService.deleteFeedback(feedbackId);
        return BaseResponse.success();
    }
}

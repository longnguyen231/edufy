package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.admin.feedback.AdminFeedbackSearchRequestDTO;
import com.vn.edufy.application.dto.response.feedback.AdminFeedbackPageResponseDTO;
import com.vn.edufy.application.mapper.AdminFeedbackApiMapper;
import com.vn.edufy.application.mapper.AdminFeedbackReqResMapper;
import com.vn.edufy.business.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/admin/feedbacks")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
public class AdminFeedbackController {

    private final FeedbackService feedbackService;
    private final AdminFeedbackReqResMapper adminFeedbackReqResMapper;
    private final AdminFeedbackApiMapper adminFeedbackApiMapper;

    @GetMapping
    public BaseResponse<AdminFeedbackPageResponseDTO> searchFeedbacks(
            @Valid AdminFeedbackSearchRequestDTO request,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", defaultValue = "createdDate,desc") String sort
    ) {
        var criteria = adminFeedbackReqResMapper.toCriteria(request);
        var aggregate = feedbackService.searchAdmin(criteria, page, size, sort);
        return BaseResponse.success(adminFeedbackApiMapper.toResponse(aggregate));
    }
}

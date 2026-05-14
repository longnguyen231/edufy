package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.mapper.TutorReqResMapper;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.TutorProfileDTO;
import com.vn.edufy.business.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/personalize")
@RequiredArgsConstructor
public class PersonalizeController {
    private final RecommendationService recommendationService;
    private final TutorReqResMapper tutorReqResMapper;

    @GetMapping("/{studentAccId}")
    public BaseResponse<List<TutorProfileDTO>> getRecommendedTutors(@PathVariable String studentAccId, @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId) throws Exception {
        List<Tutor> recommendedTutorRaw = recommendationService.getRecommendedTutors(studentAccId, sessionHeaderId);
        List<TutorProfileDTO> recommendedTutors = recommendedTutorRaw.stream()
                .map(tutorReqResMapper::from)
                .toList();
        return BaseResponse.success(recommendedTutors);
    }
}

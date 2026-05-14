package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.tutor.EditTutorRequestDTO;
import com.vn.edufy.application.dto.response.tutor.TutorMetricsResponseDTO;
import com.vn.edufy.application.mapper.TutorReqResMapper;
import com.vn.edufy.business.dto.tutor.*;
import com.vn.edufy.business.service.TutorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/v1/tutors")
@RequiredArgsConstructor
public class TutorController {

    private final TutorService tutorService;
    private final TutorReqResMapper tutorReqResMapper;

    @GetMapping
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<TutorDTO>> getTutors(@ModelAttribute @Valid TutorSearchDTO tutorSearchRequestDTO, @RequestHeader(value="x-session-id", required = false) String sessionHeaderId) {
        return BaseResponse.success(tutorService.getTutors(tutorSearchRequestDTO, sessionHeaderId));
    }

    @GetMapping("/top/booked")
    public BaseResponse<List<TutorDTO>> getTopTutors(@RequestParam(value = "limit", required = false) Integer limit) {
        int sanitizedLimit = limit == null ? 5 : limit;
        return BaseResponse.success(tutorService.getTopTutors(sanitizedLimit));
    }

    @GetMapping("/top/favorite")
    public BaseResponse<List<TutorDTO>> getTopFavouriteTutors(
            @RequestParam(value = "limit", required = false) Integer limit
    ) {
        int sanitizedLimit = limit == null ? 5 : limit;
        return BaseResponse.success(tutorService.getTopFavouriteTutors(sanitizedLimit));
    }

    @GetMapping("{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<TutorSubjectDTO> getTutorById(@PathVariable String id, @RequestHeader(value="x-session-id", required = false) String sessionHeaderId) {
        return BaseResponse.success(tutorService.getTutorSubjectById(id, sessionHeaderId));
    }

    @GetMapping("/profile/{id}")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<TutorProfileDTO> getTutorProfile(@PathVariable String id) {
        var tutorDomain = tutorService.getTutorProfileByAccountId(id);
        return BaseResponse.success(tutorDomain);
    }

    @GetMapping("/profile/preview/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<TutorProfileDTO> getTutorProfilePreview(@PathVariable String id) {
        var tutor = tutorService.getTutorProfileById(id);
        return BaseResponse.success(tutor);
    }

    @PutMapping("{id}")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<TutorProfileDTO> editTutorProfile(
            @PathVariable String id,
            @RequestBody @Valid EditTutorRequestDTO editTutorRequestDTO
    ) {
        var tutor = tutorService.editTutor(id, tutorReqResMapper.toDomain(editTutorRequestDTO));
        return BaseResponse.success(tutor);
    }

    @GetMapping("avatar")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<String> getAvatar() {
        return BaseResponse.success(tutorService.getAvatar(),"Success");
    }

    @GetMapping("/preview/{id}")
    public BaseResponse<TutorProfileDTO> getTutorPreview(@PathVariable String id, @RequestHeader(value="x-session-id", required = false) String sessionHeaderId) {
        var tutorDomain = tutorService.getTutorPreviewById(id, sessionHeaderId);
        return BaseResponse.success(tutorReqResMapper.from(tutorDomain));
    }

    @GetMapping("/{accountId}/sessions")
    @PreAuthorize("hasRole('STUDENT') or hasRole('ADMIN') or hasRole('SCHEDULE')")
    public BaseResponse<TutorSessionDTO> getAllTutorSessionsByAccountId(@PathVariable String accountId) {
        var tutorDomain = tutorService.getTutorByAccountId(accountId);
        if (tutorDomain == null) {
            try {
                return BaseResponse.success(tutorService.getTutorSessionById(accountId));
            } catch (Exception ignored) {
                throw new com.vn.common_core.exception.BusinessException(
                        org.springframework.http.HttpStatus.NOT_FOUND.value(),
                        "Tutor not found",
                        org.springframework.http.HttpStatus.NOT_FOUND);
            }
        }
        return BaseResponse.success(tutorService.getTutorSessionById(tutorDomain.getId()));
    }

    @GetMapping("favorite")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<TutorDTO>> getTutorFavorites(@ModelAttribute @Valid TutorSearchDTO tutorSearchRequestDTO) {
        return BaseResponse.success(tutorService.getTutorsByStudentId(tutorSearchRequestDTO));
    }

    @GetMapping("{accountId}/metrics")
    public BaseResponse<TutorMetricsResponseDTO> getTutorMetrics(@PathVariable String accountId) {
        var tutorDomain = tutorService.getTutorByAccountId(accountId);
        String id = tutorDomain.getId();
        TutorMetricsDTO metrics = tutorService.getTutorMetrics(id);
        return BaseResponse.success(TutorMetricsResponseDTO.builder()
                .tutorId(metrics.getTutorId())
                .recommendedCount(metrics.getRecommendedCount())
                .boostedCount(metrics.getBoostedCount())
                .date(metrics.getDate())
                .build());
    }

    @GetMapping("/payrolls")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<List<TutorPayrollDTO>> getTutorPayrolls(
            @ModelAttribute @Valid TutorPayrollSearchDTO searchDTO
    ) {
        return BaseResponse.success(tutorService.getTutorPayrolls(searchDTO));
    }
}

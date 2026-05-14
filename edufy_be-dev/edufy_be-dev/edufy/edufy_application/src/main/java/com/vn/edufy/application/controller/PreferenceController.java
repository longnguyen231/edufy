package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.common.PreferenceUpdateRequest;
import com.vn.edufy.business.dto.common.UserPreferenceDTO;
import com.vn.edufy.business.service.PreferenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
@RestController
@RequestMapping("/v1/preferences")
@RequiredArgsConstructor
public class PreferenceController {

    private final PreferenceService preferenceService;

    @GetMapping("/students/{accountId}")
    @PreAuthorize("hasRole('STUDENT') or hasRole('ADMIN')")
    public BaseResponse<UserPreferenceDTO> getStudentPreferences(@PathVariable String accountId) {
        return BaseResponse.success(preferenceService.getStudentPreferences(accountId));
    }

    @GetMapping("/tutors/{accountId}")
    @PreAuthorize("hasRole('TUTOR') or hasRole('ADMIN')")
    public BaseResponse<UserPreferenceDTO> getTutorPreferences(@PathVariable String accountId) {
        return BaseResponse.success(preferenceService.getTutorPreferences(accountId));
    }

    @PutMapping("/students/{accountId}")
    @PreAuthorize("hasRole('STUDENT') or hasRole('ADMIN')")
    public BaseResponse<UserPreferenceDTO> updateStudentPreferences(@PathVariable String accountId,
                                                                         @Valid @RequestBody PreferenceUpdateRequest request) {
        return BaseResponse.success(preferenceService.updateStudentPreferences(accountId, request.getSubjectIds()));
    }

    @PutMapping("/tutors/{accountId}")
    @PreAuthorize("hasRole('TUTOR') or hasRole('ADMIN')")
    public BaseResponse<UserPreferenceDTO> updateTutorPreferences(@PathVariable String accountId,
                                                                       @Valid @RequestBody PreferenceUpdateRequest request) {
        return BaseResponse.success(preferenceService.updateTutorPreferences(accountId, request.getSubjectIds()));
    }
}

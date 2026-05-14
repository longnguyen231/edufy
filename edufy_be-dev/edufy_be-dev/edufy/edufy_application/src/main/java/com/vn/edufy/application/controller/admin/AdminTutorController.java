package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorDetailView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchRequest;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSummaryView;
import com.vn.edufy.business.dto.tutor.admin.TutorProfileUpdateRequest;
import com.vn.edufy.business.dto.tutor.admin.TutorStatusUpdateRequest;
import com.vn.edufy.business.service.TutorManagementService;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/v1/admin/tutors")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
public class AdminTutorController {
    private final TutorManagementService tutorManagementService;

    @GetMapping
    public BaseResponse<PageResponse<AdminTutorSummaryView>> searchTutors(
            @RequestParam(value = "page", required = false) @Min(0) Integer page,
            @RequestParam(value = "size", required = false) @Min(1) @Max(200) Integer size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "statuses", required = false) Set<Status> statuses,
            @RequestParam(value = "subjectIds", required = false) Set<String> subjectIds,
            @RequestParam(value = "verified", required = false) Boolean verified,
            @RequestParam(value = "ratingFrom", required = false) Double ratingFrom,
            @RequestParam(value = "ratingTo", required = false) Double ratingTo,
            @RequestParam(value = "createdFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime createdFrom,
            @RequestParam(value = "createdTo", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime createdTo,
            @RequestParam(value = "hasActiveSubscription", required = false) Boolean hasActiveSubscription,
            @RequestParam(value = "subscriptionStatuses", required = false) Set<TutorSubscriptionStatus> subscriptionStatuses,
            @RequestParam(value = "planIds", required = false) Set<String> planIds,
            @RequestParam(value = "banned", required = false) Boolean banned
    ) {
        AdminTutorSearchRequest request = new AdminTutorSearchRequest();
        request.setPage(page);
        request.setSize(size);
        request.setSort(sort);
        request.setSearch(search);
        request.setStatuses(statuses);
        request.setSubjectIds(subjectIds);
        request.setVerified(verified);
        request.setRatingFrom(ratingFrom);
        request.setRatingTo(ratingTo);
        request.setCreatedFrom(createdFrom);
        request.setCreatedTo(createdTo);
        request.setHasActiveSubscription(hasActiveSubscription);
        request.setSubscriptionStatuses(subscriptionStatuses);
        request.setPlanIds(planIds);
        request.setBanned(banned);
        return BaseResponse.success(PageResponse.from(tutorManagementService.search(request)));
    }

    @GetMapping("/{tutorId}")
    public BaseResponse<AdminTutorDetailView> getTutorDetail(@PathVariable String tutorId) {
        return BaseResponse.success(tutorManagementService.getDetail(tutorId));
    }

    @PatchMapping("/{tutorId}/status")
    public BaseResponse<AdminTutorDetailView> updateStatus(@PathVariable String tutorId,
                                                           @RequestBody @Valid TutorStatusUpdateRequest request) {
        return BaseResponse.success(tutorManagementService.updateStatus(tutorId, request));
    }

    @PutMapping("/{tutorId}")
    public BaseResponse<AdminTutorDetailView> updateProfile(@PathVariable String tutorId,
                                                            @RequestBody @Valid TutorProfileUpdateRequest request) {
        return BaseResponse.success(tutorManagementService.updateProfile(tutorId, request));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportTutors(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "statuses", required = false) Set<Status> statuses,
            @RequestParam(value = "subjectIds", required = false) Set<String> subjectIds,
            @RequestParam(value = "verified", required = false) Boolean verified,
            @RequestParam(value = "ratingFrom", required = false) Double ratingFrom,
            @RequestParam(value = "ratingTo", required = false) Double ratingTo,
            @RequestParam(value = "createdFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime createdFrom,
            @RequestParam(value = "createdTo", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime createdTo,
            @RequestParam(value = "hasActiveSubscription", required = false) Boolean hasActiveSubscription,
            @RequestParam(value = "subscriptionStatuses", required = false) Set<TutorSubscriptionStatus> subscriptionStatuses,
            @RequestParam(value = "planIds", required = false) Set<String> planIds,
            @RequestParam(value = "banned", required = false) Boolean banned
    ) {
        AdminTutorSearchRequest request = new AdminTutorSearchRequest();
        request.setSearch(search);
        request.setStatuses(statuses);
        request.setSubjectIds(subjectIds);
        request.setVerified(verified);
        request.setRatingFrom(ratingFrom);
        request.setRatingTo(ratingTo);
        request.setCreatedFrom(createdFrom);
        request.setCreatedTo(createdTo);
        request.setHasActiveSubscription(hasActiveSubscription);
        request.setSubscriptionStatuses(subscriptionStatuses);
        request.setPlanIds(planIds);
        request.setBanned(banned);
        byte[] data = tutorManagementService.exportAllTutors(request);
        String filename = "tutors_" + DateTimeFormatter.ofPattern("yyyyMMdd_HHmm").format(OffsetDateTime.now()) + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}

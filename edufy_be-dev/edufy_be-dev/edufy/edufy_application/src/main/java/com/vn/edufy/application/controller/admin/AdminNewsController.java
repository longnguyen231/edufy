package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.admin.news.AdminNewsFilterRequestDTO;
import com.vn.edufy.application.dto.request.common.DeleteRequest;
import com.vn.edufy.application.dto.request.news.*;
import com.vn.edufy.application.dto.request.news.NewsUpdateRequestDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.common.RecycleResponse;
import com.vn.edufy.application.dto.response.news.AdminNewsDetailResponseDTO;
import com.vn.edufy.application.dto.response.news.AdminNewsSummaryResponseDTO;
import com.vn.edufy.application.mapper.news.NewsReqResMapper;
import com.vn.edufy.application.security.CurrentAdminResolver;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.service.NewsService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/v1/admin/news")
@PreAuthorize("hasRole('ADMIN') or hasRole('SCHEDULE')")
@RequiredArgsConstructor
public class AdminNewsController {

    private final NewsService newsService;
    private final NewsReqResMapper newsReqResMapper;
    private final CurrentAdminResolver currentAdminResolver;

    @GetMapping
    public BaseResponse<PageResponse<AdminNewsSummaryResponseDTO>> searchNews(
            @ModelAttribute @Valid AdminNewsFilterRequestDTO request
    ) {
        var searchDto = newsReqResMapper.toAdminSearchDTO(request);
        var apiPage = newsService.searchAdminViews(searchDto)
                .map(newsReqResMapper::toAdminSummary);
        return BaseResponse.success(PageResponse.from(apiPage));
    }

    @GetMapping("/{id}")
    public BaseResponse<AdminNewsDetailResponseDTO> getNewsDetail(@PathVariable String id) {
        return BaseResponse.success(newsReqResMapper.toAdminDetail(newsService.getAdminDetailView(id)));
    }

    @PostMapping
    public BaseResponse<AdminNewsDetailResponseDTO> createNews(@Valid @RequestBody NewsCreateRequestDTO request) {
        var admin = currentAdminResolver.getCurrentAdmin();
        var news = newsService.createNews(newsReqResMapper.toCreateCommand(request), admin);
        return BaseResponse.success(newsReqResMapper.toAdminDetail(news));
    }

    @PutMapping("/{id}")
    public BaseResponse<AdminNewsDetailResponseDTO> updateNews(
            @PathVariable String id,
            @Valid @RequestBody NewsUpdateRequestDTO request
    ) {
        var admin = currentAdminResolver.getCurrentAdmin();
        var news = newsService.updateNews(id, newsReqResMapper.toUpdateCommand(request), admin);
        return BaseResponse.success(newsReqResMapper.toAdminDetail(news));
    }

    @PatchMapping("/{id}/status")
    public BaseResponse<Void> changeStatus(
            @PathVariable String id,
            @Valid @RequestBody NewsStatusUpdateRequestDTO request
    ) {
        newsService.changeStatus(id, request.getNewStatus());
        return BaseResponse.success();
    }

    @PatchMapping("/{id}/featured")
    public BaseResponse<Void> toggleFeatured(
            @PathVariable String id,
            @Valid @RequestBody NewsFeaturedUpdateRequestDTO request
    ) {
        newsService.toggleFeatured(id, request.getIsFeatured());
        return BaseResponse.success();
    }

    @DeleteMapping("/{id}")
    public BaseResponse<RecycleResponse> deleteNews(@PathVariable String id, @RequestBody(required = false) DeleteRequest request) {
        DeleteRequest working = request != null ? request : new DeleteRequest();
        var admin = currentAdminResolver.getCurrentAdmin();
        var record = newsService.deleteNews(id, DeletionMetadataDTO.builder()
                .entityType("NEWS")
                .entityId(id)
                .module(working.getModule())
                .reason(working.getReason())
                .deletedBy(admin != null
                        ? (org.springframework.util.StringUtils.hasText(admin.getUsername()) ? admin.getUsername() : admin.getId())
                        : "unknown")
                .build());
        return BaseResponse.success(new RecycleResponse(record != null ? record.getId() : null));
    }

    @PostMapping("/{id}/restore")
    public BaseResponse<AdminNewsDetailResponseDTO> restoreNews(@PathVariable String id) {
        var restored = newsService.restoreNews(id);
        return BaseResponse.success(newsReqResMapper.toAdminDetail(restored));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> exportNews(
            @ModelAttribute @Valid AdminNewsFilterRequestDTO request
    ) {
        byte[] data = newsService.exportNews(newsReqResMapper.toAdminSearchDTO(request));
        String filename = "news_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

}

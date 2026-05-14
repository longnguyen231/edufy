package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.storage.PresignUploadRequestDTO;
import com.vn.edufy.application.dto.response.storage.PresignUploadResponseDTO;
import com.vn.edufy.business.service.FileStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/s3")
@RequiredArgsConstructor
public class S3Controller {

    private final FileStorageService fileStorageService;

//    @PreAuthorize("isAuthenticated()")
    @PostMapping("/presign")
    public BaseResponse<PresignUploadResponseDTO> createPresignedUpload(@Valid @RequestBody PresignUploadRequestDTO request) {
        var presignedUpload = fileStorageService.createPresignedUpload(
                request.getFileName(),
                request.getContentType(),
                request.getContentLength(),
                request.getDirectory()
        );
        var response = PresignUploadResponseDTO.builder()
                .uploadUrl(presignedUpload.getUploadUrl())
                .fileUrl(presignedUpload.getFileUrl())
                .key(presignedUpload.getKey())
                .expiresAt(presignedUpload.getExpiresAt())
                .headers(presignedUpload.getHeaders())
                .method(presignedUpload.getMethod())
                .build();
        return BaseResponse.success(response);
    }
}

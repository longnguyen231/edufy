package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.attachment.AttachmentTutorRequestDTO;
import com.vn.edufy.application.mapper.AttachmentReqResMapper;
import com.vn.edufy.business.service.AttachmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/attachments")
@RequiredArgsConstructor
public class AttachmentController {

    private final AttachmentService attachmentService;
    private final AttachmentReqResMapper attachmentReqResMapper;

    @PostMapping("tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<String> saveTutor(@RequestBody AttachmentTutorRequestDTO attachmentTutorRequestDTO) {
        attachmentService.saveTutor(attachmentReqResMapper.from(attachmentTutorRequestDTO));
        return BaseResponse.success();
    }
}

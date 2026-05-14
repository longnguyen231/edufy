package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.support.CreateSupportRequestDTO;
import com.vn.edufy.application.dto.request.support.EditSupportRequestDTO;
import com.vn.edufy.application.dto.response.support.SupportRequestResponse;
import com.vn.edufy.application.mapper.SupportRequestReqResMapper;
import com.vn.edufy.business.dto.support.SupportRequestDTO;
import com.vn.edufy.business.dto.support.SupportRequestSearchDTO;
import com.vn.edufy.business.service.SupportRequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/supports")
@RequiredArgsConstructor
public class SupportRequestController {
    private final SupportRequestService supportRequestService;
    private final SupportRequestReqResMapper supportRequestReqResMapper;

    @PostMapping
    public BaseResponse<Void> create(@RequestBody @Valid CreateSupportRequestDTO createSupportRequestDTO) {
        supportRequestService.create(supportRequestReqResMapper.from(createSupportRequestDTO));
        return BaseResponse.success();
    }

    @GetMapping
    public BaseResponse<List<SupportRequestResponse>> search(
            @ModelAttribute SupportRequestSearchDTO request
    ) {
        Page<SupportRequestDTO> result = supportRequestService.search(request);
        Page<SupportRequestResponse> responsePage =
                result.map(supportRequestReqResMapper::toResponse);
        return BaseResponse.success(responsePage);
    }

    @PatchMapping("{id}")
    public BaseResponse<Void> update(@PathVariable String id ,@RequestBody @Valid EditSupportRequestDTO request) {
        supportRequestService.editStatus(id, request.getStatus());
        return BaseResponse.success();
    }
}

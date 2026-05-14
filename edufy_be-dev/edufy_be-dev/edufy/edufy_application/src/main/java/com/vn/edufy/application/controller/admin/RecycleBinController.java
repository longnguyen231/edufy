package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.business.dto.recyclebin.RecycleBinRecordViewDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinSearchRequestDTO;
import com.vn.edufy.business.service.RecycleBinService;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/admin/recycle-bin")
@RequiredArgsConstructor
public class RecycleBinController {

    private final RecycleBinService recycleBinService;

    @GetMapping
    public BaseResponse<PageResponse<RecycleBinRecordViewDTO>> list(@Valid RecycleBinSearchRequestDTO request) {
        return BaseResponse.success(PageResponse.from(recycleBinService.listDeleted(request)));
    }

    @PostMapping("/{entityType}/{id}/restore")
    public BaseResponse<RecycleBinRecordViewDTO> restore(@PathVariable String entityType, @PathVariable String id) {
        return BaseResponse.success(recycleBinService.restoreView(entityType, id));
    }

    @DeleteMapping("/{entityType}/{id}")
    public BaseResponse<Void> purge(@PathVariable String entityType, @PathVariable String id) {
        recycleBinService.purge(entityType, id);
        return BaseResponse.success();
    }
}

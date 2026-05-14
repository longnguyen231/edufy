package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.adminaccount.AdminAccountSearchRequestDTO;
import com.vn.edufy.application.dto.request.adminaccount.CreateAdminAccountRequestDTO;
import com.vn.edufy.application.dto.request.adminaccount.UpdateAdminAccountRequestDTO;
import com.vn.edufy.application.dto.request.adminaccount.UpdateAdminRolesRequestDTO;
import com.vn.edufy.application.dto.response.adminaccount.AdminAccountMetricsResponseDTO;
import com.vn.edufy.application.dto.response.adminaccount.AdminAccountResponseDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.mapper.AdminAccountReqResMapper;
import com.vn.edufy.business.service.AdminAccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/admin/accounts")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('ACCOUNT') or hasRole('ADMIN')")
public class AdminAccountController {

    private final AdminAccountService adminAccountService;
    private final AdminAccountReqResMapper adminAccountReqResMapper;

    @PostMapping
    public BaseResponse<AdminAccountResponseDTO> create(@RequestBody @Valid CreateAdminAccountRequestDTO request) {
        var dto = adminAccountService.createAdmin(adminAccountReqResMapper.toCreateCommand(request));
        return BaseResponse.success(adminAccountReqResMapper.toResponse(dto));
    }

    @PutMapping("/{id}")
    public BaseResponse<AdminAccountResponseDTO> update(@PathVariable String id, @RequestBody @Valid UpdateAdminAccountRequestDTO request) {
        var dto = adminAccountService.updateAdmin(adminAccountReqResMapper.toUpdateCommand(id, request));
        return BaseResponse.success(adminAccountReqResMapper.toResponse(dto));
    }

    @PatchMapping("/{id}/enable")
    public BaseResponse<Void> enable(@PathVariable String id, @RequestParam boolean enabled) {
        adminAccountService.setEnabled(id, enabled);
        return BaseResponse.success();
    }

    @PatchMapping("/{id}/verify-email")
    public BaseResponse<Void> verifyEmail(@PathVariable String id) {
        adminAccountService.verifyEmail(id);
        return BaseResponse.success();
    }

    @PatchMapping("/{id}/roles")
    public BaseResponse<Void> updateRoles(@PathVariable String id, @RequestBody @Valid UpdateAdminRolesRequestDTO request) {
        adminAccountService.assignRoles(id, request.getRoles());
        return BaseResponse.success();
    }

    @GetMapping("/{id}")
    public BaseResponse<AdminAccountResponseDTO> detail(@PathVariable String id) {
        var dto = adminAccountService.getById(id);
        return BaseResponse.success(adminAccountReqResMapper.toResponse(dto));
    }

    @GetMapping
    public BaseResponse<PageResponse<AdminAccountResponseDTO>> search(
            AdminAccountSearchRequestDTO request,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", defaultValue = "createdTimestamp,desc") String sort
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 200), parseSort(sort));
        var criteria = adminAccountReqResMapper.toSearchCriteria(request);
        Page<AdminAccountResponseDTO> result = adminAccountService.search(criteria, pageable)
                .map(adminAccountReqResMapper::toResponse);
        return BaseResponse.success(PageResponse.from(result));
    }

    @GetMapping("/metrics")
    public BaseResponse<AdminAccountMetricsResponseDTO> metrics(AdminAccountSearchRequestDTO request) {
        var criteria = adminAccountReqResMapper.toSearchCriteria(request);
        var metrics = adminAccountService.metrics(criteria);
        return BaseResponse.success(adminAccountReqResMapper.toMetricsResponse(metrics));
    }

    private Sort parseSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdTimestamp"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }
}

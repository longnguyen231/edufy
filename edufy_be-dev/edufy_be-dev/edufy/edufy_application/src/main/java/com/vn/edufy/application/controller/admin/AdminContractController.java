package com.vn.edufy.application.controller.admin;

import com.vn.common_core.exception.BusinessException;
import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.admin.contract.*;
import com.vn.edufy.application.dto.request.admin.contract.AdminContractSubmitRequestDTO;
import com.vn.edufy.application.dto.response.admin.contract.*;
import com.vn.edufy.application.dto.response.admin.contract.ContractVersionResponseDTO;
import com.vn.edufy.application.dto.response.admin.contract.ContractHistoryResponseDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.mapper.AdminContractCommandMapper;
import com.vn.edufy.application.mapper.AdminContractApiReqResMapper;
import com.vn.edufy.application.mapper.AdminContractReqResMapper;
import com.vn.edufy.application.security.CurrentAdminResolver;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.dto.contract.AdminContractDTO;
import com.vn.edufy.business.dto.contract.AdminContractSearchCriteriaDTO;
import com.vn.edufy.business.service.AdminContractService;
import com.vn.edufy.business.service.ContractWorkflowService;
import com.vn.edufy.business.service.ContractService;
import com.vn.edufy.business.service.ContractTemplateService;
import com.vn.edufy.business.dto.contract.AdminContractStatusChangeCommandDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import com.vn.edufy.business.service.SignatureStampService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import java.io.IOException;

@RestController
@RequestMapping("/v1/admin/contracts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('FINANCE') or hasRole('ADMIN')")
public class AdminContractController {

    private final AdminContractService adminContractService;
    private final ContractWorkflowService contractWorkflowService;
    private final ContractService contractService;
    private final ContractTemplateService contractTemplateService;
    private final SignatureStampService signatureStampService;
    private final AdminContractCommandMapper adminContractCommandMapper;
    private final AdminContractApiReqResMapper adminContractApiReqResMapper;
    private final AdminContractReqResMapper adminContractReqResMapper;
    private final CurrentAdminResolver currentAdminResolver;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "lastModifiedDate",
            "effectiveDate",
            "expiresAt",
            "submittedAt",
            "approvedAt",
            "title",
            "code"
    );

    @GetMapping("/templates")
    public BaseResponse<List<ContractTemplateSummaryResponseDTO>> listTemplates() {
        var templates = contractTemplateService.listActiveTemplates();
        var responses = templates.stream()
                .map(template -> ContractTemplateSummaryResponseDTO.builder()
                        .id(template.getId())
                        .title(template.getTitle())
                        .updatedAt(toOffsetDateTime(template.getLastModifiedDate()))
                        .build())
                .toList();
        return BaseResponse.success(responses);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> createContract(@Valid @RequestBody CreateContractRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractService.createNewContract(adminContractCommandMapper.toCreateCommand(request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/renew")
    public BaseResponse<AdminContractDetailResponseDTO> renewContract(@PathVariable String id,
                                                                      @Valid @RequestBody RenewContractRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractService.renewContract(adminContractCommandMapper.toRenewCommand(id, request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<PageResponse<AdminContractSummaryResponseDTO>> searchContracts(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "status", required = false) Set<String> statuses,
            @RequestParam(value = "counterpartyId", required = false) String counterpartyId,
            @RequestParam(value = "tag", required = false) Set<String> tags,
            @RequestParam(value = "effectiveFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime effectiveFrom,
            @RequestParam(value = "effectiveTo", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime effectiveTo,
            @RequestParam(value = "expiresFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime expiresFrom,
            @RequestParam(value = "expiresTo", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime expiresTo,
            @RequestParam(value = "updatedFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime updatedFrom,
            @RequestParam(value = "updatedTo", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime updatedTo,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", defaultValue = "lastModifiedDate,DESC") String sort,
            @RequestParam(value = "renewable", required = false, defaultValue = "false") Boolean renewable
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, parseSort(sort));
        var criteria = AdminContractSearchCriteriaDTO.builder()
                .query(query)
                .statuses(parseStatuses(statuses))
                .counterpartyId(counterpartyId)
                .tagIds(tags)
                .effectiveFrom(toLocalDateTime(effectiveFrom))
                .effectiveTo(toLocalDateTime(effectiveTo))
                .expiresFrom(toLocalDateTime(expiresFrom))
                .expiresTo(toLocalDateTime(expiresTo))
                .updatedFrom(toLocalDateTime(updatedFrom))
                .updatedTo(toLocalDateTime(updatedTo))
                .renewable(renewable)
                .build();

        Page<AdminContractDTO> result = adminContractService.search(criteria, pageable);
        Page<AdminContractSummaryResponseDTO> apiPage = result.map(adminContractReqResMapper::fromSummary);
        return BaseResponse.success(PageResponse.from(apiPage));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> getContract(@PathVariable String id) {
        var detail = adminContractService.get(id);
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> updateContract(@PathVariable String id,
                                                                       @Valid @RequestBody AdminContractUpdateRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var businessDto = adminContractReqResMapper.toBusiness(request);
        businessDto.setId(id);
        businessDto.setUpdatedBy(adminId);
        var detail = adminContractService.update(businessDto);
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> submitContract(@PathVariable String id,
                                                                       @Valid @RequestBody AdminContractSubmitRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractWorkflowService.submit(adminContractApiReqResMapper.toCommand(id, request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> approveContract(@PathVariable String id,
                                                                        @Valid @RequestBody AdminContractApproveRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractWorkflowService.approve(adminContractApiReqResMapper.toCommand(id, request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> rejectContract(@PathVariable String id,
                                                                       @Valid @RequestBody AdminContractRejectRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractWorkflowService.reject(adminContractApiReqResMapper.toCommand(id, request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/reopen")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> reopenContract(@PathVariable String id,
                                                                       @Valid @RequestBody AdminContractReopenRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractWorkflowService.reopen(adminContractApiReqResMapper.toCommand(id, request, adminId));
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> updateStatus(@PathVariable String id,
                                                                     @Valid @RequestBody AdminContractStatusUpdateRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var detail = contractWorkflowService.changeStatus(AdminContractStatusChangeCommandDTO.builder()
                .contractId(id)
                .actorId(adminId)
                .targetStatus(request.getStatus())
                .reason(request.getReason())
                .build());
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    @PostMapping("/{id}/versions")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<ContractVersionResponseDTO> createVersion(@PathVariable String id,
                                                                  @Valid @RequestBody ContractVersionCreateRequestDTO request) {
        String adminId = resolveCurrentAdminId();
        var version = adminContractService.createVersion(adminContractApiReqResMapper.toCommand(id, request, adminId));
        return BaseResponse.success(adminContractApiReqResMapper.toResponse(version));
    }

    @PostMapping("/{id}/versions/{versionId}/lock")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<ContractVersionResponseDTO> lockVersion(@PathVariable String id,
                                                                @PathVariable String versionId) {
        String adminId = resolveCurrentAdminId();
        var version = adminContractService.lockVersion(adminContractApiReqResMapper.toCommand(id, versionId, adminId));
        return BaseResponse.success(adminContractApiReqResMapper.toResponse(version));
    }

    @GetMapping("/{id}/versions")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<List<ContractVersionResponseDTO>> listVersions(@PathVariable String id) {
        var versions = adminContractService.listVersions(id);
        return BaseResponse.success(adminContractApiReqResMapper.toVersionResponses(versions));
    }

    @GetMapping("/{id}/versions/{versionId}")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<ContractVersionResponseDTO> getVersion(@PathVariable String id,
                                                               @PathVariable String versionId) {
        var version = adminContractService.getVersion(id, versionId);
        return BaseResponse.success(adminContractApiReqResMapper.toResponse(version));
    }

    @GetMapping("/{id}/versions/{versionId}/diff/{otherVersionId}")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<ContractVersionDiffResponseDTO> diff(@PathVariable String id,
                                                             @PathVariable String versionId,
                                                             @PathVariable String otherVersionId) {
        var diff = adminContractService.diff(id, versionId, otherVersionId);
        return BaseResponse.success(adminContractApiReqResMapper.toResponse(diff));
    }

    @GetMapping("/{id}/timeline")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<List<ContractTimelineEntryResponseDTO>> timeline(@PathVariable String id) {
        var entries = adminContractService.timeline(id);
        return BaseResponse.success(adminContractApiReqResMapper.toTimelineResponses(entries));
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<List<ContractHistoryResponseDTO>> history(@PathVariable String id) {
        var history = adminContractService.history(id);
        return BaseResponse.success(history.stream()
                .map(adminContractReqResMapper::toHistoryResponse)
                .toList());
    }

    @PostMapping(value = "/{id}/sign", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<AdminContractDetailResponseDTO> signWithSignature(@PathVariable String id,
                                                                          @RequestPart("signatureFile") MultipartFile signatureFile,
                                                                          @RequestPart(value = "signerRole", required = false) String signerRole) throws IOException {
        if (signatureFile == null || signatureFile.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "File chữ ký không được để trống.", HttpStatus.BAD_REQUEST);
        }
        // Template placeholder Bên B: role=PARTY_B_TUTOR (signerRole=TUTOR), nên mặc định dùng role này
        String role = org.springframework.util.StringUtils.hasText(signerRole) ? signerRole : "PARTY_B_TUTOR";
        String contentType = signatureFile.getContentType() == null ? "image/png" : signatureFile.getContentType();
        String base64 = Base64.getEncoder().encodeToString(signatureFile.getBytes());
        String dataUrl = "data:" + contentType + ";base64," + base64;

        signatureStampService.applySignature(id, dataUrl, role);
        contractService.createSignedVersion(id, "ADMIN");
        var detail = adminContractService.get(id);
        return BaseResponse.success(adminContractReqResMapper.fromBusiness(detail));
    }

    private OffsetDateTime toOffsetDateTime(LocalDateTime value) {
        return value == null ? null : value.atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET);
    }

    private String resolveCurrentAdminId() {
        return currentAdminResolver.getCurrentAdmin().getId();
    }

    private Set<ContractStatus> parseStatuses(Set<String> statuses) {
        if (statuses == null || statuses.isEmpty()) {
            return null;
        }
        try {
            return statuses.stream()
                    .map(status -> ContractStatus.valueOf(status.trim().toUpperCase(Locale.ROOT)))
                    .collect(Collectors.toSet());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Trạng thái hợp đồng không hợp lệ.", HttpStatus.BAD_REQUEST);
        }
    }

    private Sort parseSort(String sort) {
        String defaultProperty = "lastModifiedDate";
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, defaultProperty);
        }
        String[] segments = sort.split(",");
        String property = segments[0].trim();
        if (!ALLOWED_SORT_FIELDS.contains(property)) {
            property = defaultProperty;
        }
        Sort.Direction direction = Sort.Direction.ASC;
        if (segments.length > 1) {
            direction = Arrays.stream(Sort.Direction.values())
                    .filter(dir -> dir.name().equalsIgnoreCase(segments[1]))
                    .findFirst()
                    .orElse(Sort.Direction.ASC);
        }
        return Sort.by(direction, property);
    }

    private LocalDateTime toLocalDateTime(OffsetDateTime value) {
        return value == null ? null : value.toLocalDateTime();
    }
}

package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.admin.contract.AdminContractUpdateRequestDTO;
import com.vn.edufy.application.dto.response.admin.contract.AdminContractDetailResponseDTO;
import com.vn.edufy.application.dto.response.admin.contract.AdminContractSummaryResponseDTO;
import com.vn.edufy.application.dto.response.admin.contract.ContractHistoryResponseDTO;
import com.vn.edufy.business.dto.contract.AdminContractDTO;
import com.vn.edufy.business.dto.contract.ContractHistoryViewDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.Map;

@Mapper(componentModel = "spring")
public interface AdminContractReqResMapper {

    @Mapping(target = "startDate", expression = "java(toLocalDateTime(request.getStartDate()))")
    @Mapping(target = "endDate", expression = "java(toLocalDateTime(request.getEndDate()))")
    @Mapping(target = "effectiveDate", expression = "java(toLocalDateTime(request.getEffectiveDate()))")
    @Mapping(target = "expiresAt", expression = "java(toLocalDateTime(request.getExpiresAt()))")
    AdminContractDTO toBusiness(AdminContractUpdateRequestDTO request);

    @Mapping(target = "startDate", expression = "java(toOffsetDateTime(domain.getStartDate()))")
    @Mapping(target = "endDate", expression = "java(toOffsetDateTime(domain.getEndDate()))")
    @Mapping(target = "effectiveDate", expression = "java(toOffsetDateTime(domain.getEffectiveDate()))")
    @Mapping(target = "expiresAt", expression = "java(toOffsetDateTime(domain.getExpiresAt()))")
    @Mapping(target = "submittedAt", expression = "java(toOffsetDateTime(domain.getSubmittedAt()))")
    @Mapping(target = "approvedAt", expression = "java(toOffsetDateTime(domain.getApprovedAt()))")
    @Mapping(target = "allowedActions", source = "allowedActions")
    @Mapping(target = "tutorWantRenew", source = "tutorWantRenew")
    AdminContractDetailResponseDTO fromBusiness(AdminContractDTO domain);

    @Mapping(target = "startDate", expression = "java(toOffsetDateTime(domain.getStartDate()))")
    @Mapping(target = "endDate", expression = "java(toOffsetDateTime(domain.getEndDate()))")
    @Mapping(target = "effectiveDate", expression = "java(toOffsetDateTime(domain.getEffectiveDate()))")
    @Mapping(target = "expiresAt", expression = "java(toOffsetDateTime(domain.getExpiresAt()))")
    @Mapping(target = "updatedAt", expression = "java(toOffsetDateTime(domain.getUpdatedAt()))")
    @Mapping(target = "expiringSoon", source = "expiringSoon")
    @Mapping(target = "hasLockedVersion", source = "hasLockedVersion")
    @Mapping(target = "hasSignedPdf", source = "hasSignedPdf")
    @Mapping(target = "tutorWantRenew", source = "tutorWantRenew")
    AdminContractSummaryResponseDTO fromSummary(AdminContractDTO domain);

    @Mapping(target = "createdAt", expression = "java(toOffsetDateTime(domain.getCreatedDate()))")
    @Mapping(target = "changes", expression = "java(toFieldChangeResponses(domain.getChanges()))")
    ContractHistoryResponseDTO toHistoryResponse(ContractHistoryViewDTO domain);

    default OffsetDateTime toOffsetDateTime(LocalDateTime source) {
        return source == null ? null : source.atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET);
    }

    default LocalDateTime toLocalDateTime(OffsetDateTime source) {
        return source == null ? null : source.toLocalDateTime();
    }

    default Map<String, ContractHistoryResponseDTO.FieldChangeResponse> toFieldChangeResponses(Map<String, ContractHistoryViewDTO.FieldChangeDTO> changes) {
        if (changes == null) {
            return Map.of();
        }
        return changes.entrySet()
                .stream()
                .collect(java.util.stream.Collectors.toMap(
                        Map.Entry::getKey,
                        entry -> ContractHistoryResponseDTO.FieldChangeResponse.builder()
                                .from(entry.getValue().getFrom())
                                .to(entry.getValue().getTo())
                                .build()
                ));
    }
}

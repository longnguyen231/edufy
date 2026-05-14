package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.admin.contract.*;
import com.vn.edufy.application.dto.request.admin.contract.AdminContractReopenRequestDTO;
import com.vn.edufy.application.dto.response.admin.contract.ContractTimelineEntryResponseDTO;
import com.vn.edufy.application.dto.response.admin.contract.ContractVersionDiffResponseDTO;
import com.vn.edufy.application.dto.response.admin.contract.ContractVersionResponseDTO;
import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.dto.contract.*;
import com.vn.edufy.business.dto.contract.AdminContractSubmitCommandDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.mapstruct.Mapper;
import org.mapstruct.MapperConfig;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.MappingInheritanceStrategy;
import org.mapstruct.ReportingPolicy;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

@Mapper(componentModel = "spring")
@MapperConfig(
        componentModel = MappingConstants.ComponentModel.SPRING,
        unmappedTargetPolicy = ReportingPolicy.IGNORE,
        mappingInheritanceStrategy = MappingInheritanceStrategy.AUTO_INHERIT_FROM_CONFIG
)
public interface AdminContractApiReqResMapper {

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "submittedBy", expression = "java(adminId)")
    AdminContractSubmitCommandDTO toCommand(String contractId, AdminContractSubmitRequestDTO request, String adminId);

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "approvedBy", expression = "java(adminId)")
    AdminContractApprovalCommandDTO toCommand(String contractId, AdminContractApproveRequestDTO request, String adminId);

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "rejectedBy", expression = "java(adminId)")
    AdminContractRejectCommandDTO toCommand(String contractId, AdminContractRejectRequestDTO request, String adminId);

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "reopenedBy", expression = "java(adminId)")
    AdminContractReopenCommandDTO toCommand(String contractId, AdminContractReopenRequestDTO request, String adminId);

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "authorId", expression = "java(adminId)")
    ContractVersionCreateCommandDTO toCommand(String contractId, ContractVersionCreateRequestDTO request, String adminId);

    @Mapping(target = "contractId", source = "contractId")
    @Mapping(target = "versionId", source = "versionId")
    @Mapping(target = "lockedBy", expression = "java(adminId)")
    ContractVersionLockCommandDTO toCommand(String contractId, String versionId, String adminId);

    @Mapping(target = "lockedAt", expression = "java(toOffsetDateTime(version.getLockedAt()))")
    @Mapping(target = "createdAt", expression = "java(toOffsetDateTime(version.getCreatedAt()))")
    ContractVersionResponseDTO toResponse(ContractVersion version);

    List<ContractVersionResponseDTO> toVersionResponses(List<ContractVersion> versions);

    ContractTimelineEntryResponseDTO toResponse(ContractTimelineEntryDTO entry);

    List<ContractTimelineEntryResponseDTO> toTimelineResponses(List<ContractTimelineEntryDTO> entries);

    ContractVersionDiffResponseDTO toResponse(ContractVersionDiffViewDTO view);

    default OffsetDateTime toOffsetDateTime(LocalDateTime source) {
        return source == null ? null : source.atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET);
    }

}

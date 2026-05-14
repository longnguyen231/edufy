package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractActivityLog;
import com.vn.edufy.business.dto.contract.ContractTimelineEntryDTO;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.dto.contract.AdminContractDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

import java.util.Collections;
import java.util.List;
import java.util.Set;

@Mapper(componentModel = "spring")
public interface AdminContractMapper {

    @Mapping(target = "status", source = "contractStatus", qualifiedByName = "mapStatus")
    @Mapping(target = "tagIds", expression = "java(defaultTagIds())")
    @Mapping(target = "attachmentIds", expression = "java(defaultAttachmentIds())")
    @Mapping(target = "contractTemplateId", source = "contractTemplateId")
    @Mapping(target = "tutorId", source = "tutorId")
    @Mapping(target = "createdBy", source = "createBy")
    @Mapping(target = "updatedBy", source = "lastModifiedBy")
    @Mapping(target = "updatedAt", source = "lastModifiedDate")
    AdminContractDTO toDetail(Contract contract);

    @Mapping(target = "status", source = "contractStatus", qualifiedByName = "mapStatus")
    @Mapping(target = "tagIds", expression = "java(defaultTagIds())")
    @Mapping(target = "updatedAt", source = "lastModifiedDate")
    @Mapping(target = "contractTemplateId", source = "contractTemplateId")
    @Mapping(target = "tutorId", source = "tutorId")
    @Mapping(target = "attachmentIds", expression = "java(defaultAttachmentIds())")
    @Mapping(target = "createdBy", source = "createBy")
    @Mapping(target = "updatedBy", source = "lastModifiedBy")
    AdminContractDTO toSummary(Contract contract);

    @Mapping(target = "action", expression = "java(log.getAction())")
    @Mapping(target = "metadata", expression = "java(log.getMetadata())")
    ContractTimelineEntryDTO toTimelineEntry(ContractActivityLog log);

    default ContractVersion enrichVersion(ContractVersion version) {
        return version;
    }

    @Named("mapStatus")
    default ContractStatus mapStatus(String legacyStatus) {
        return ContractStatus.fromLegacy(legacyStatus);
    }

    default Set<String> defaultTagIds() {
        return Collections.emptySet();
    }

    default List<String> defaultAttachmentIds() {
        return Collections.emptyList();
    }
}

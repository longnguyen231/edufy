package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.admin.contract.CreateContractRequestDTO;
import com.vn.edufy.application.dto.request.admin.contract.RenewContractRequestDTO;
import com.vn.edufy.business.dto.contract.CreateContractCommandDTO;
import com.vn.edufy.business.dto.contract.RenewContractCommandDTO;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AdminContractCommandMapper {

    default CreateContractCommandDTO toCreateCommand(CreateContractRequestDTO request, String adminId) {
        return CreateContractCommandDTO.builder()
                .adminId(adminId)
                .title(request.getTitle())
                .contractTemplateId(request.getContractTemplateId())
                .tutorId(request.getTutorId())
                .contractType(request.getContractType())
                .counterpartyId(request.getCounterpartyId())
                .startDate(toLocalDateTime(request.getStartDate()))
                .endDate(toLocalDateTime(request.getEndDate()))
                .effectiveDate(toLocalDateTime(request.getEffectiveDate()))
                .expiresAt(toLocalDateTime(request.getExpiresAt()))
                .contractRate(request.getContractRate())
                .paymentTerm(request.getPaymentTerm())
                .paymentAccount(request.getPaymentAccount())
                .adminNotes(request.getAdminNotes())
                .contentHtml(request.getContentHtml())
                .build();
    }

    default RenewContractCommandDTO toRenewCommand(String contractId, RenewContractRequestDTO request, String adminId) {
        return RenewContractCommandDTO.builder()
                .adminId(adminId)
                .baseContractId(contractId)
                .titleOverride(request.getTitleOverride())
                .contractTypeOverride(request.getContractTypeOverride())
                .counterpartyOverride(request.getCounterpartyOverride())
                .contractTemplateOverride(request.getContractTemplateOverride())
                .startDate(toLocalDateTime(request.getStartDate()))
                .endDate(toLocalDateTime(request.getEndDate()))
                .effectiveDate(toLocalDateTime(request.getEffectiveDate()))
                .expiresAt(toLocalDateTime(request.getExpiresAt()))
                .contractRate(request.getContractRate())
                .paymentTerm(request.getPaymentTerm())
                .paymentAccount(request.getPaymentAccount())
                .adminNotes(request.getAdminNotes())
                .contentHtml(request.getContentHtml())
                .build();
    }

    default LocalDateTime toLocalDateTime(OffsetDateTime value) {
        return value == null ? null : value.toLocalDateTime();
    }
}

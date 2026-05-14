package com.vn.edufy.common.enums.contract;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ContractSignatureStatusConverter implements AttributeConverter<ContractSignatureStatus, String> {

    @Override
    public String convertToDatabaseColumn(ContractSignatureStatus attribute) {
        return attribute == null ? null : attribute.getDbValue();
    }

    @Override
    public ContractSignatureStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ContractSignatureStatus.fromDbValue(dbData);
    }
}

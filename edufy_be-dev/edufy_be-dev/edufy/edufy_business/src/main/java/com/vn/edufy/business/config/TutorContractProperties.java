package com.vn.edufy.business.config;

import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.CollectionUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Data
@Component
@ConfigurationProperties(prefix = "edufy.contract.tutor")
public class TutorContractProperties {

    private String templateCode = "TUTOR_CONTRACT_V1";
    private String templateId;
    private String templateTitle = "Hợp đồng gia sư";
    private String templatePath = "templates/contract/tutor_contract_template.html";
    private Party partyA = new Party();
    private ContractDefaults contractDefaults = new ContractDefaults();
    private List<SignaturePlaceholder> signaturePlaceholders = new ArrayList<>();

    public Optional<SignaturePlaceholder> findPlaceholder(String templateCode, String role) {
        if (CollectionUtils.isEmpty(signaturePlaceholders)) {
            return Optional.empty();
        }
        return signaturePlaceholders.stream()
                .filter(ph -> ph.getRole().equalsIgnoreCase(role)
                        && (ph.getTemplateCode() == null
                        || ph.getTemplateCode().equalsIgnoreCase(templateCode)))
                .findFirst();
    }

    public Optional<SignaturePlaceholder> findPlaceholderByKey(String role) {
        if (CollectionUtils.isEmpty(signaturePlaceholders)) {
            return Optional.empty();
        }
        return signaturePlaceholders.stream()
                .filter(ph -> ph.getRole().equalsIgnoreCase(role))
                .findFirst();
    }

    @Data
    public static class Party {
        private String name;
        private String representative;
        private String address;
        private String phone;
        private String location;
    }

    @Data
    public static class ContractDefaults {
        private String subjects = "";
        private String classLevel = "";
        private String studentName = "";
        private String schedule = "";
        private String rate = "";
        private String paymentMethod = "Tiền mặt";
        private Integer durationMonths = 3;
    }

    @Data
    public static class SignaturePlaceholder {
        private String templateCode;
        private String role;
        private int pageNumber = 1;
        private float x;
        private float y;
        private float width;
        private float height;
        private ContractSignatureRole signerRole = ContractSignatureRole.TUTOR;
        private String placeholderText = "Chưa ký";
    }

    public boolean matchesTemplateIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return templateId == null || templateId.isBlank();
        }
        if (templateId != null && !templateId.isBlank()
                && templateId.equalsIgnoreCase(identifier)) {
            return true;
        }
        return templateCode != null && templateCode.equalsIgnoreCase(identifier);
    }

    public boolean matchesContractType(String contractType) {
        if (contractType == null || contractType.isBlank() || templateCode == null) {
            return false;
        }
        return templateCode.equalsIgnoreCase(contractType);
    }
}

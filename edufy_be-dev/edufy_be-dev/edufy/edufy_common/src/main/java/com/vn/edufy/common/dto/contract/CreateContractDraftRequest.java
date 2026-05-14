package com.vn.edufy.common.dto.contract;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CreateContractDraftRequest {
    private String templateId;
    private String tutorId;
    private String fullName;
    private String dateOfBirth;
    private String address;
    private String phone;
    private String signatureUrl; // ✅ thay vì MultipartFile
}

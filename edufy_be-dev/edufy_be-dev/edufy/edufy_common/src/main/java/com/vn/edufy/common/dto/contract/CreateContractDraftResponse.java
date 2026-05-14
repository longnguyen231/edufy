package com.vn.edufy.common.dto.contract;

import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class CreateContractDraftResponse {
    private String contractId;
    private String previewId;
    private String signatureAttachmentId;
}

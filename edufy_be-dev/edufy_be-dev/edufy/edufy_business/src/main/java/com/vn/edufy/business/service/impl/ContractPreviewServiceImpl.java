// com.vn.edufy.business.service.impl.ContractPreviewServiceImpl.java
package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.service.ContractPreviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ContractPreviewServiceImpl implements ContractPreviewService {

    private final ContractDocumentService contractDocumentService;

    @Override
    public String buildPreviewHtml(String contractId) {
        return contractDocumentService.renderHtml(contractId);
    }

    @Override
    public byte[] buildPreviewPdf(String contractId) {
        return contractDocumentService.renderPdf(contractId);
    }
}

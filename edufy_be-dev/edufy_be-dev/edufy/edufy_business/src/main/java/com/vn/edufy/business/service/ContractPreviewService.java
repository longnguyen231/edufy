package com.vn.edufy.business.service;

public interface ContractPreviewService {
    String buildPreviewHtml(String contractId);
    byte[] buildPreviewPdf(String contractId); // optional
}

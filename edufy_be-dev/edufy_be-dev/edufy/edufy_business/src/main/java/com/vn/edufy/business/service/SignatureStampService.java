package com.vn.edufy.business.service;

public interface SignatureStampService {
    void applySignature(String contractId,
                        String signatureBase64,
                        String signerRole);
}

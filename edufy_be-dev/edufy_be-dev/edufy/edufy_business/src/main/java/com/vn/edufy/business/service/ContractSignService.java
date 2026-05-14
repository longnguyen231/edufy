package com.vn.edufy.business.service;

import org.springframework.web.multipart.MultipartFile;

public interface ContractSignService {
    void signByTutor(String contractId, String tutorId, MultipartFile signedFile);

    void finalizeContract(String contractId);
}

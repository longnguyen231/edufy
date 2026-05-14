package com.vn.edufy.business.service;

import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.dto.ApprovalMailDTO;
import com.vn.edufy.common.dto.RejectionMailDTO;
import com.vn.edufy.common.dto.contract.SignedContractMailDTO;

public interface EmailService {
    void sendOtp(OtpMailDTO otpMailDTO);
    void sendApproval(ApprovalMailDTO approvalMailDTO);
    void sendRejection(RejectionMailDTO rejectionMailDTO);
    void sendSignedContractMail(SignedContractMailDTO signedContractMailDTO);
}

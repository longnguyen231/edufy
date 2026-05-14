package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.session.MailSessionDTO;
import com.vn.edufy.common.dto.ApprovalMailDTO;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.dto.RejectionMailDTO;
import com.vn.edufy.common.dto.contract.SignedContractMailDTO;
import com.vn.edufy.common.enums.session.Status;

public interface EmailKafkaProducerRepository {
    void sendOtp(OtpMailDTO otpMailDTO);
    void sendApproval(ApprovalMailDTO approvalMailDTO);
    void sendRejection(RejectionMailDTO rejectionMailDTO);
    void publishSignedContract(SignedContractMailDTO signedContractMailDTO);
}

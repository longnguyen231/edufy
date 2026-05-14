package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.repository.EmailKafkaProducerRepository;
import com.vn.edufy.business.service.EmailService;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.dto.ApprovalMailDTO;
import com.vn.edufy.common.dto.RejectionMailDTO;
import com.vn.edufy.common.dto.contract.SignedContractMailDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final EmailKafkaProducerRepository kafkaProducer;

    @Override
    public void sendOtp(OtpMailDTO otpMailDTO) {
        kafkaProducer.sendOtp(otpMailDTO);
    }

    @Override
    public void sendApproval(ApprovalMailDTO approvalMailDTO) {
        kafkaProducer.sendApproval(approvalMailDTO);
    }

    @Override
    public void sendRejection(RejectionMailDTO rejectionMailDTO) {
        kafkaProducer.sendRejection(rejectionMailDTO);
    }
    @Override
    public void sendSignedContractMail(SignedContractMailDTO signedContractMailDTO) {
        kafkaProducer.publishSignedContract(signedContractMailDTO);
    }

}

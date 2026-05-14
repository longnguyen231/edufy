package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.repository.EmailKafkaProducerRepository;
import com.vn.edufy.common.dto.ApprovalMailDTO;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.dto.RejectionMailDTO;
import com.vn.edufy.common.dto.contract.SignedContractMailDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class EmailKafkaProducerRepositoryImpl implements EmailKafkaProducerRepository {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Override
    public void sendOtp(OtpMailDTO otpMailDTO) {
        kafkaTemplate.send("send-otp-mail", otpMailDTO.getTo(), otpMailDTO);
    }

    @Override
    public void sendApproval(ApprovalMailDTO approvalMailDTO) {
        kafkaTemplate.send("send-approval-mail", approvalMailDTO.getTo(), approvalMailDTO);
    }

    @Override
    public void sendRejection(RejectionMailDTO rejectionMailDTO) {
        kafkaTemplate.send("send-rejection-mail", rejectionMailDTO.getTo(), rejectionMailDTO);
    }

    @Override
    public void publishSignedContract(SignedContractMailDTO signedContractMailDTO) {
        kafkaTemplate.send("mail.signed-contract", signedContractMailDTO.getTo(), signedContractMailDTO);
    }
}

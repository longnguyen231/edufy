package com.vn.edufy.common.dto.contract;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractSigningViewDTO {
    private String contractId;
    private String contractStatus;
    private String contractTemplateId;
    private String templateTitle;
    private String templateContent;
    private String tutorId;
    private String tutorFirstName;
    private String tutorLastName;
    private String tutorEmail;
    private String tutorPhone;
    private Instant tutorDob;
    private String tutorAddress;
    private LocalDateTime createdDate;
    private String signedPdfUrl;
    private String partyAName;
    private String partyARepresentative;
    private String partyAAddress;
    private String partyAPhone;
    private String partyBFullName;
    private String partyBBirthYear;
    private String partyBAddress;
    private String partyBPhone;
    private String contractNumber;
    private String contractDate;
    private String contractLocation;
    private String contractStartDate;
    private String contractEndDate;
    private String contractSubjects;
    private String contractClass;
    private String contractStudentName;
    private String contractSchedule;
    private String contractRate;
    private String contractValue;
    private String paymentAccount;
    private String contractEffectiveDate;
    private String contractExpirationDate;
//    private String contractPaymentMethod;
    private Map<String, String> signatureUrls;
    private boolean skipRegistrationStep;
}

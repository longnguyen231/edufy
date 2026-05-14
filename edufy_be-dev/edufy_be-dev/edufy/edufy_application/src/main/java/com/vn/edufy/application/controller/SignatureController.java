package com.vn.edufy.application.controller;

import com.vn.edufy.application.dto.request.contract.FinalizeContractRequestDTO;
import com.vn.edufy.application.dto.request.contract.SignContractRequestDTO;
import com.vn.edufy.business.config.AwsS3Properties;
import com.vn.edufy.business.exception.SignatureStampErrorCode;
import com.vn.edufy.business.exception.SignatureStampException;
import com.vn.edufy.business.service.ContractService;
import com.vn.edufy.business.service.ContractSignService;
import com.vn.edufy.business.service.SignatureStampService;
import com.vn.edufy.business.service.ContractSignTokenService;
import com.vn.edufy.common.dto.contract.ContractSigningViewDTO;
import com.vn.common_core.response.BaseResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

@Slf4j
@RestController
@RequestMapping("/contracts")
@RequiredArgsConstructor
public class SignatureController {

    private static final String CONTRACT_DIR = "contract";

    private final SignatureStampService signatureStampService;
    private final ContractSignService contractSignService;
    private final ContractService contractService;
    private final ContractSignTokenService contractSignTokenService;
    private final AwsS3Properties awsS3Properties;
    private final S3Client s3Client;

    @PostMapping(value = "/sign-contract", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<BaseResponse<ContractSigningViewDTO>> signContract(@Valid @RequestBody SignContractRequestDTO request,
                                                                             @RequestParam("token") String token,
                                                                             @RequestParam("email") String email) {
        try {
            contractSignTokenService.requireValidToken(
                    request.getContractId(),
                    token,
                    email,
                    true
            );
            signatureStampService.applySignature(
                    request.getContractId(),
                    request.getSignature(),
                    request.getSignerRole()
            );
            var dto = contractService.enrichAfterTutorSign(
                    request.getContractId(),
                    request.getContractValue(),
                    request.getPaymentAccount(),
                    request.getEffectiveDate(),
                    request.getEndDate()
            );
            return ResponseEntity.ok(BaseResponse.success(dto));
        } catch (SignatureStampException ex) {
            HttpStatus status = mapStatus(ex.getErrorCode());
            return ResponseEntity.status(status).body(BaseResponse.error(status, ex.getMessage()));
        }
    }

    @GetMapping(value = "/get-signed-contract", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<ByteArrayResource> getSignedContract(@RequestParam("contractId") String contractId,
                                                               @RequestParam("token") String token,
                                                               @RequestParam("email") String email) {
        contractSignTokenService.requireValidToken(contractId, token, email, true);
        GetObjectRequest request = GetObjectRequest.builder()
                .bucket(awsS3Properties.getBucket())
                .key(buildContractKey(contractId))
                .build();
        try (ResponseInputStream<GetObjectResponse> s3Object = s3Client.getObject(request)) {
            byte[] pdfBytes = s3Object.readAllBytes();
            ByteArrayResource resource = new ByteArrayResource(pdfBytes);
            String filename = contractId + "-signed.pdf";
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .contentLength(pdfBytes.length)
                    .body(resource);
        } catch (NoSuchKeyException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Signed contract not found", ex);
        } catch (S3Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to read signed contract from S3", ex);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to read signed contract", ex);
        }
    }

    @PostMapping("/finalize-contract")
    public ResponseEntity<Void> finalizeContract(@Valid @RequestBody FinalizeContractRequestDTO request,
                                                 @RequestParam("token") String token,
                                                 @RequestParam("email") String email
    ) {
        log.info("[finalizeContract] Received finalize request for contract {}", request.getContractId());
        contractSignTokenService.requireValidToken(request.getContractId(), token, email, true);
        contractSignService.finalizeContract(request.getContractId());
        log.info("[finalizeContract] Completed finalize workflow for contract {}", request.getContractId());
        return ResponseEntity.ok().build();
    }

    private String buildContractKey(String contractId) {
        return CONTRACT_DIR + "/" + contractId + ".pdf";
    }

    private HttpStatus mapStatus(SignatureStampErrorCode errorCode) {
        return switch (errorCode) {
            case CONTRACT_NOT_FOUND -> HttpStatus.NOT_FOUND;
            case SIGNATURE_DECODE_FAILED, INVALID_INPUT -> HttpStatus.BAD_REQUEST;
            case PDF_PROCESSING_ERROR -> HttpStatus.UNPROCESSABLE_ENTITY;
        };
    }
}

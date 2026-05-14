

package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.contract.TutorContractStatusDTO;
import com.vn.edufy.business.exception.SignatureStampErrorCode;
import com.vn.edufy.business.service.*;
import com.vn.edufy.common.dto.contract.ContractSigningViewDTO;
import com.vn.edufy.common.dto.contract.ContractTemplateDTO;
import com.vn.edufy.common.dto.contract.CreateContractDraftResponse;
import com.vn.edufy.business.service.ContractSignTokenService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.xwpf.usermodel.ParagraphAlignment;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.HashMap;

@Slf4j
@RestController
@RequestMapping("/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;
    private final ContractDraftService draftService;
    private final ContractPreviewService previewService;
    private final ContractSignService signService;
    private final ContractTemplateService contractTemplateService;
    private final ContractSignTokenService contractSignTokenService;

    @GetMapping("/{id}")
    public BaseResponse<ContractSigningViewDTO> getContractForSigning(
            @PathVariable String id,
            @RequestParam String token,
            @RequestParam String email
    ) {
        contractSignTokenService.requireValidToken(id, token, email, true);
        var dto = contractService.getContractForSigning(id);
        return BaseResponse.success(dto);
    }

    @GetMapping("/template/{id}")
    public ResponseEntity<BaseResponse<ContractTemplateDTO>> getTemplate(@PathVariable String id) {
        var template = contractService.getTemplateById(id);
        return ResponseEntity.ok(BaseResponse.success(template));
    }

    @GetMapping("/tutor/{tutorId}")
    public BaseResponse<TutorContractStatusDTO> getTutorContractStatus(@PathVariable String tutorId) {
        TutorContractStatusDTO statusDTO = contractService.getTutorContractStatus(tutorId);
        return BaseResponse.success(statusDTO);
    }

    @PostMapping("/draft")
    public ResponseEntity<BaseResponse<CreateContractDraftResponse>> createDraft(
            @RequestBody com.vn.edufy.common.dto.contract.CreateContractDraftRequest request
    ) {
        var res = draftService.createDraft(request);
        return ResponseEntity.ok(BaseResponse.success(res));
    }

    @GetMapping(value = "/draft/{id}", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> getDraft(@PathVariable String id) {
        var pdfBytes = draftService.getDraftById(id);

        var headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.inline().filename("contract-draft.pdf").build());

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    @GetMapping("/preview/{id}")
    public ResponseEntity<String> previewHtml(@PathVariable String id) {
        var html = previewService.buildPreviewHtml(id);
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_HTML)
                .body(html);
    }

    @GetMapping("/{id}/download-doc")
    public ResponseEntity<?> downloadTemplateDoc(@PathVariable String id) {
        var template = contractTemplateService.getTemplateById(id);
        try (var baos = new ByteArrayOutputStream()) {
            XWPFDocument doc = new XWPFDocument();

            XWPFParagraph titleP = doc.createParagraph();
            titleP.setAlignment(ParagraphAlignment.CENTER);
            XWPFRun titleRun = titleP.createRun();
            titleRun.setBold(true);
            titleRun.setFontFamily("Times New Roman");
            titleRun.setFontSize(16);
            titleRun.setText(template.getTitle());
            titleRun.addBreak();

            String content = template.getContent()
                    .replaceAll("\\{\\{.*?\\}\\}", "_____________")
                    .replaceAll("<br ?/?>", "\n")
                    .replaceAll("<[^>]+>", "");

            for (String line : content.split("\n")) {
                XWPFParagraph p = doc.createParagraph();
                p.setAlignment(ParagraphAlignment.BOTH);
                XWPFRun run = p.createRun();
                run.setFontFamily("Times New Roman");
                run.setFontSize(12);
                run.setText(line);
            }

            doc.write(baos);
            byte[] bytes = baos.toByteArray();

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=hop_dong_gia_su.docx")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(bytes);
        } catch (IOException e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(BaseResponse.error(HttpStatus.INTERNAL_SERVER_ERROR, "Cannot generate DOCX"));
        }
    }

//    @PostMapping("/finalize-contract")
//    public BaseResponse<Void> finalizeContract(@Valid @RequestBody FinalizeContractRequestDTO request) {
//        log.info("[finalizeContract] Received finalize request for contract {}", request.getContractId());
//        contractSignService.finalizeContract(request.getContractId());
//        log.info("[finalizeContract] Completed finalize workflow for contract {}", request.getContractId());
//        return BaseResponse.success();
//    }

    private HttpStatus mapStatus(SignatureStampErrorCode errorCode) {
        return switch (errorCode) {
            case CONTRACT_NOT_FOUND -> HttpStatus.NOT_FOUND;
            case SIGNATURE_DECODE_FAILED, INVALID_INPUT -> HttpStatus.BAD_REQUEST;
            case PDF_PROCESSING_ERROR -> HttpStatus.UNPROCESSABLE_ENTITY;
        };
    }
}

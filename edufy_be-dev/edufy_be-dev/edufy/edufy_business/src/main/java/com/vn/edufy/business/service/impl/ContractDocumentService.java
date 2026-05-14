package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractSignatureRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.itextpdf.html2pdf.ConverterProperties;
import com.itextpdf.html2pdf.HtmlConverter;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.common.enums.contract.ContractSignatureStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.util.StreamUtils;
import com.vn.common_core.exception.BusinessException;
import org.springframework.http.HttpStatus;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.Base64;
import java.io.InputStream;

@Service
@RequiredArgsConstructor
@Slf4j
public class ContractDocumentService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Pattern PLACEHOLDER_PATTERN = Pattern.compile("\\{\\{\\s*([\\w\\.]+)\\s*}}");
    private static final String PARTY_A_ROLE_KEY = "PARTY_A_REPRESENTATIVE";
    private static final String DEFAULT_PARTY_A_SIGNATURE_PATH = "classpath:static/signatures/Edufy.png";

    private final ContractRepository contractRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final AttachmentRepository attachmentRepository;
    private final ContractSignatureRepository contractSignatureRepository;
    private final TutorContractProperties tutorContractProperties;
    private final ResourceLoader resourceLoader;

    private String cachedTemplate;

    public ContractContext loadContext(String contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND));
        Tutor tutor = resolveTutor(contract);
        Map<String, String> variables = buildVariables(contract, tutor);
        Map<String, String> signatureUrls = resolveSignatureUrls(contractId);
        injectSignatureVariables(variables, signatureUrls);
        String html = applyTemplate(variables);
        return new ContractContext(contract, tutor, variables, html, signatureUrls);
    }

    public byte[] renderPdf(String contractId) {
        return renderPdf(loadContext(contractId));
    }

    public byte[] renderPdf(ContractContext context) {
        try (var baos = new ByteArrayOutputStream()) {
            HtmlConverter.convertToPdf(context.html(), baos, new ConverterProperties());
            return baos.toByteArray();
        } catch (IOException ex) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Unable to render PDF for contract " + context.contract().getId(),
                    HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    public String renderHtml(String contractId) {
        return loadContext(contractId).html();
    }

    public Map<String, String> previewVariables(String contractId) {
        return loadContext(contractId).variables();
    }

    public String getTemplateSource() {
        ensureTemplateLoaded();
        return cachedTemplate;
    }

    private Tutor resolveTutor(Contract contract) {
        if (contract.getTutorId() == null || contract.getTutorId().isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Hợp đồng chưa gắn với gia sư.",
                    HttpStatus.BAD_REQUEST);
        }
        return tutorRepository.getUserById(contract.getTutorId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư của hợp đồng " + contract.getId(),
                        HttpStatus.NOT_FOUND));
    }

    private Map<String, String> buildVariables(Contract contract, Tutor tutor) {
        var variables = new HashMap<String, String>();
        TutorContractProperties.Party partyA = tutorContractProperties.getPartyA();
        TutorContractProperties.ContractDefaults defaults = tutorContractProperties.getContractDefaults();

        variables.put("partyA.name", nullSafe(partyA.getName()));
        variables.put("partyA.representative", nullSafe(partyA.getRepresentative()));
        variables.put("partyA.address", nullSafe(partyA.getAddress()));
        variables.put("partyA.phone", nullSafe(partyA.getPhone()));
        variables.put("partyA.location", nullSafe(partyA.getLocation()));

        variables.put("partyB.fullName", buildTutorFullName(tutor));
        variables.put("partyB.birthYear", tutor.getDateOfBirth() != null
                ? String.valueOf(LocalDate.ofInstant(tutor.getDateOfBirth(), DateTimeConstant.VIETNAM_ZONE_ID).getYear())
                : "");
        variables.put("partyB.address", nullSafe(tutor.getAddress()));
        variables.put("partyB.phone", nullSafe(tutor.getPhoneNumber()));

        variables.put("contract.number", nullSafe(contract.getCode(), contract.getId()));
        variables.put("contract.date", formatDate(contract.getCreateDate()));
        variables.put("contract.location",
                nullSafe(partyA.getLocation(), partyA.getAddress()));
        variables.put("contract.startDate", formatDate(contract.getStartDate()));
        variables.put("contract.endDate", formatDate(contract.getEndDate()));
        variables.put("contract.subjects", nullSafe(defaults.getSubjects()));
        variables.put("contract.class", nullSafe(defaults.getClassLevel()));
        variables.put("contract.studentName", nullSafe(defaults.getStudentName()));
        variables.put("contract.schedule", nullSafe(defaults.getSchedule()));
        variables.put("contract.rate", contract.getContractRate() != null
                ? contract.getContractRate().toPlainString()
                : nullSafe(defaults.getRate()));
        variables.put("contract.paymentMethod", nullSafe(contract.getPaymentTerm(), defaults.getPaymentMethod()));

        return variables;
    }

    private void injectSignatureVariables(Map<String, String> variables, Map<String, String> signatureUrls) {
        var placeholders = tutorContractProperties.getSignaturePlaceholders();
        if (placeholders == null || placeholders.isEmpty()) {
            return;
        }
        for (TutorContractProperties.SignaturePlaceholder placeholder : placeholders) {
            String key = placeholder.getRole();
            String variableKey = "signature." + key;
            String markup = buildSignatureMarkup(
                    signatureUrls.get(key),
                    placeholder.getPlaceholderText() == null ? "Chưa ký" : placeholder.getPlaceholderText()
            );
            variables.put(variableKey, markup);
        }
    }

    private String buildSignatureMarkup(String url, String placeholderText) {
        if (url == null || url.isBlank()) {
            return "<div class=\"signature-placeholder\">" + escapeHtml(placeholderText) + "</div>";
        }
        return "<img src=\"" + escapeHtml(url) + "\" alt=\"Chữ ký\" />";
    }

    private Map<String, String> resolveSignatureUrls(String contractId) {
        var placeholders = tutorContractProperties.getSignaturePlaceholders();
        if (placeholders == null || placeholders.isEmpty()) {
            return Map.of();
        }

        var signatures = contractSignatureRepository.findByContractId(contractId);
        if (signatures.isEmpty()) {
            return Map.of();
        }

        var latestByRole = signatures.stream()
                .filter(sig -> !sig.isDeleted())
                .filter(sig -> sig.getStatus() == ContractSignatureStatus.SIGNED)
                .filter(sig -> sig.getRole() != null)
                .collect(Collectors.toMap(
                        ContractSignature::getRole,
                        sig -> sig,
                        (sig1, sig2) -> pickLatest(sig1, sig2)
                ));

        if (latestByRole.isEmpty()) {
            return Map.of();
        }

        var attachments = attachmentRepository.findByEntityIdAndType(contractId, EntityType.CONTRACT_SIGNATURE);
        Map<String, Attachment> attachmentById = attachments.stream()
                .collect(Collectors.toMap(Attachment::getId, attachment -> attachment));

        var result = new HashMap<String, String>();
        for (TutorContractProperties.SignaturePlaceholder placeholder : placeholders) {
            ContractSignatureRole signerRole = placeholder.getSignerRole();
            var signature = signerRole == null ? null : latestByRole.get(signerRole);
            String value = null;
            if (signature != null) {
                var attachment = signature.getAttachmentId() == null
                        ? null
                        : attachmentById.get(signature.getAttachmentId());
                if (attachment != null && attachment.getUrl() != null) {
                    value = attachment.getUrl();
                }
            }
            if (value == null && placeholder.getPlaceholderText() != null) {
                value = placeholder.getPlaceholderText();
            }
            if (value != null) {
                result.put(placeholder.getRole(), value);
            }
        }

        // Ensure Edufy (party A) signature is always available and image-based.
        String partyASign = result.get(PARTY_A_ROLE_KEY);
        String dataUri = loadPartyASignatureDataUri();
        boolean hasValidImage = partyASign != null
                && (partyASign.startsWith("http://")
                || partyASign.startsWith("https://")
                || partyASign.startsWith("data:"));
        if (!hasValidImage && dataUri != null) {
            result.put(PARTY_A_ROLE_KEY, dataUri);
        } else if (partyASign == null && dataUri != null) {
            result.put(PARTY_A_ROLE_KEY, dataUri);
        }
        return result;
    }

    private ContractSignature pickLatest(ContractSignature first, ContractSignature second) {
        if (first.getSignedAt() == null) {
            return second;
        }
        if (second.getSignedAt() == null) {
            return first;
        }
        return first.getSignedAt().isAfter(second.getSignedAt()) ? first : second;
    }

    private String buildTutorFullName(Tutor tutor) {
        String last = nullSafe(tutor.getLastName());
        String first = nullSafe(tutor.getFirstName());
        String fullName = (last + " " + first).trim();
        return fullName.isEmpty() ? nullSafe(tutor.getUsername()) : fullName;
    }

    private String applyTemplate(Map<String, String> variables) {
        ensureTemplateLoaded();
        Matcher matcher = PLACEHOLDER_PATTERN.matcher(cachedTemplate);
        StringBuffer buffer = new StringBuffer();
        while (matcher.find()) {
            String key = matcher.group(1).trim();
            String replacement = variables.getOrDefault(key, "");
            matcher.appendReplacement(buffer, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(buffer);
        return buffer.toString();
    }

    private void ensureTemplateLoaded() {
        if (cachedTemplate != null) {
            return;
        }
        try {
            String path = tutorContractProperties.getTemplatePath();
            Resource resource = resourceLoader.getResource("classpath:" + path);
            if (!resource.exists()) {
                throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR.value(),
                        "Contract template not found at " + path,
                        HttpStatus.INTERNAL_SERVER_ERROR);
            }
            try (var inputStream = resource.getInputStream()) {
                cachedTemplate = StreamUtils.copyToString(inputStream, StandardCharsets.UTF_8);
            }
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Unable to load contract template",
                    HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private String nullSafe(String value) {
        return value == null ? "" : value;
    }

    private String nullSafe(String primary, String fallback) {
        return (primary == null || primary.isBlank()) ? nullSafe(fallback) : primary;
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String loadPartyASignatureDataUri() {
        try {
            Resource resource = resourceLoader.getResource(DEFAULT_PARTY_A_SIGNATURE_PATH);
            if (!resource.exists()) {
                return null;
            }
            try (InputStream is = resource.getInputStream()) {
                byte[] bytes = is.readAllBytes();
                String base64 = Base64.getEncoder().encodeToString(bytes);
                return "data:image/png;base64," + base64;
            }
        } catch (IOException e) {
            log.warn("Unable to load default Edufy signature from {}", DEFAULT_PARTY_A_SIGNATURE_PATH, e);
            return null;
        }
    }

    private String formatDate(LocalDateTime date) {
        if (Objects.isNull(date)) {
            return "";
        }
        return date.format(DATE_FORMATTER);
    }

    public record ContractContext(Contract contract,
                                  Tutor tutor,
                                  Map<String, String> variables,
                                  String html,
                                  Map<String, String> signatureUrls) {
    }
}

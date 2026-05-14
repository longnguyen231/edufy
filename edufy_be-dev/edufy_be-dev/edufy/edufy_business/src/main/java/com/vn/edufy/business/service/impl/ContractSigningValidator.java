package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.exception.SignatureStampErrorCode;
import com.vn.edufy.business.exception.SignatureStampException;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.common.enums.tutor.Status;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ContractSigningValidator {

    private final UserRepository<Tutor> tutorRepository;

    public Tutor ensureTutorApproved(Contract contract) {
        if (contract == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hợp đồng không hợp lệ.",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (contract.isDeleted()) {
            throw new BusinessException(
                    HttpStatus.GONE.value(),
                    "Hợp đồng đã bị hủy.",
                    HttpStatus.GONE
            );
        }

        String tutorId = contract.getTutorId();
        if (tutorId == null || tutorId.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hợp đồng chưa gắn với ứng viên.",
                    HttpStatus.BAD_REQUEST
            );
        }

        Tutor tutor = tutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy thông tin ứng viên.",
                        HttpStatus.NOT_FOUND
                ));

        if (tutor.getStatus() != Status.ACTIVE) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hồ sơ ứng viên chưa được duyệt.",
                    HttpStatus.BAD_REQUEST
            );
        }

        return tutor;
    }

    public void validateSignaturePlacement(Integer pageNumber,
                                           Float normalizedX,
                                           Float normalizedY,
                                           Float widthRatio,
                                           Float heightRatio) {
        if (pageNumber == null || pageNumber <= 0) {
            throw invalidInput("Số trang phải lớn hơn 0.");
        }

        ensureNormalizedValue(normalizedX, "Tọa độ X đã chuẩn hóa không hợp lệ.");
        ensureNormalizedValue(normalizedY, "Tọa độ Y đã chuẩn hóa không hợp lệ.");
        ensureNormalizedValue(widthRatio, "Tỷ lệ chiều rộng không hợp lệ.");
        ensureNormalizedValue(heightRatio, "Tỷ lệ chiều cao không hợp lệ.");
    }

    private void ensureNormalizedValue(Float value, String message) {
        if (value == null || Float.isNaN(value) || Float.isInfinite(value) || value < 0f || value > 1f) {
            throw invalidInput(message);
        }
    }

    private SignatureStampException invalidInput(String message) {
        return new SignatureStampException(SignatureStampErrorCode.INVALID_INPUT, message);
    }
}

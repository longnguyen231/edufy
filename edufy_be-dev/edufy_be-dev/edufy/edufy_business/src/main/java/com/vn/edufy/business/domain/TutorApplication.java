package com.vn.edufy.business.domain;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class TutorApplication {
    private String id;
    private String tutorId;
    private String firstName;
    private String lastName;
    private LocalDate dateOfBirth;
    private String gender;
    private String email;
    private String phone;
    private String address;
    private String strength;
    private String weakness;
    private String experience;
    private String certificate;
    private LocalDateTime submittedAt = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
    private LocalDateTime lastRejectedAt;
    private int rejectedCount;
    private ApplicationStatus status = ApplicationStatus.PENDING;
    private List<String> subjectIds;
    private List<String> certificates;

    public void validateBeforeSubmit(LocalDateTime now) {
        if (this.status == ApplicationStatus.PENDING) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Bạn đã nộp hồ sơ và đang chờ xét duyệt.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (this.rejectedCount >= 3) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Bạn đã ứng tuyển lại quá 3 lần. Vui lòng chờ xét duyệt hoặc liên hệ hỗ trợ.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (this.lastRejectedAt != null && this.lastRejectedAt.plusDays(7).isAfter(now)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Bạn chỉ có thể nộp lại sau 7 ngày kể từ lần bị từ chối gần nhất.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (this.status == ApplicationStatus.APPROVED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hồ sơ của bạn đã được duyệt. Không thể nộp lại.",
                    HttpStatus.BAD_REQUEST
            );
        }
    }
}

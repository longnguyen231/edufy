package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.support.*;
import com.vn.edufy.business.repository.SupportRequestRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.SupportRequestService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SupportRequestServiceImpl implements SupportRequestService {

    private final SupportRequestRepository supportRequestRepository;
    private final UserRepository<Student> userStudentRepository;
    private final UserRepository<Tutor> userTutorRepository;

    @Override
    public void create(SupportRequest supportRequest) {
        Instant startOfDay = LocalDate.now()
                .atStartOfDay(DateTimeConstant.VIETNAM_ZONE_ID)
                .toInstant();
        Instant endOfDay = LocalDate.now()
                .atTime(LocalTime.MAX)
                .atZone(DateTimeConstant.VIETNAM_ZONE_ID)
                .toInstant();
        if (supportRequestRepository.existsByEmailInDay(
                supportRequest.getEmail(),
                startOfDay,
                endOfDay,
                SupportStatus.NEW,
                supportRequest.getPhone()
        )) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Mỗi ngày mỗi email hoặc số điện thoại chỉ được gửi 1 yêu cầu hỗ trợ",
                    HttpStatus.CONFLICT
            );
        }
        String accountId = UserUtil.getCurrentUserId();
        Role role = UserUtil.getCurrentUserRole();
        if (accountId == null || role == null) {
            supportRequest.setEntityType(EntityType.GUEST);
            supportRequest.setEntityId(null);
            supportRequest.setCreatedBy(null);
            supportRequest.setStatus(SupportStatus.NEW);
            supportRequestRepository.save(supportRequest);
            return;
        }
        switch (role) {
            case STUDENT -> {
                Student student = userStudentRepository.getUserByAccountId(accountId);
                if (student != null) {
                    supportRequest.setEntityId(student.getId());
                    supportRequest.setEntityType(EntityType.STUDENT);
                    supportRequest.setCreatedBy(student.getId());
                }
            }
            case TUTOR -> {
                Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
                if (tutor != null) {
                    supportRequest.setEntityId(tutor.getId());
                    supportRequest.setEntityType(EntityType.TUTOR);
                    supportRequest.setCreatedBy(tutor.getId());
                }
            }
            default -> {
                supportRequest.setEntityType(EntityType.GUEST);
                supportRequest.setEntityId(null);
                supportRequest.setCreatedBy(accountId);
            }
        }
        supportRequest.setStatus(SupportStatus.NEW);
        supportRequestRepository.save(supportRequest);
    }

    @Override
    public void editStatus(String id , SupportStatus status) {
        SupportRequest supportRequest = supportRequestRepository.findById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Tutor not found for student",
                        HttpStatus.NOT_FOUND
                ));
        if(supportRequest.getStatus() == SupportStatus.CALLED
        || supportRequest.getStatus() == SupportStatus.DONE) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Yêu cầu hỗ trợ đã được xử lý, không thể thay đổi trạng thái",
                    HttpStatus.CONFLICT
            );
        }
        supportRequest.setStatus(status);
        supportRequestRepository.save(supportRequest);
    }

    @Override
    public Page<SupportRequestDTO> search(SupportRequestSearchDTO searchDTO) {
        SupportRequestSearchDTO safe = searchDTO == null ? new SupportRequestSearchDTO() : searchDTO;
        Pageable pageable = safe.toPageable();
        SupportRequestFilterDTO filter = safe.getFilter();
        SupportRequestSearchCriteria criteria = SupportRequestSearchCriteria.builder()
                .keyword(filter != null ? filter.getKeyword() : null)
                .entityTypes(filter != null ? filter.getEntityTypes() : null)
                .statuses(filter != null ? filter.getStatuses() : null)
                .createdFrom(filter != null ? toInstant(filter.getCreatedFrom()) : null)
                .createdTo(filter != null ? toInstant(filter.getCreatedTo()) : null)
                .build();
        Page<SupportRequest> requests = supportRequestRepository.search(criteria, pageable);
        return requests.map(this::mapToDto);
    }

    private SupportRequestDTO mapToDto(SupportRequest supportRequest) {
        EntityType entityType = supportRequest.getEntityType();
        boolean loggedIn = !(entityType == EntityType.GUEST && supportRequest.getEntityId() == null);
        return SupportRequestDTO.builder()
                .id(supportRequest.getId())
                .fullName(supportRequest.getFullName())
                .phone(supportRequest.getPhone())
                .email(supportRequest.getEmail())
                .message(supportRequest.getMessage())
                .status(supportRequest.getStatus())
                .entityType(entityType)
                .loggedIn(loggedIn)
                .createdDate(supportRequest.getCreatedDate())
                .lastModifiedDate(supportRequest.getLastModifiedDate())
                .build();
    }

    private Instant toInstant(OffsetDateTime offsetDateTime) {
        return offsetDateTime == null ? null : offsetDateTime.toInstant();
    }

}

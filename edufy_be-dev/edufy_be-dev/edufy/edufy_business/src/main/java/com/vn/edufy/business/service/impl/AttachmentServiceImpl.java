package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.attachment.AttachmentTutorDTO;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.AttachmentService;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttachmentServiceImpl implements AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final UserRepository<Tutor> userTutorRepository;

    @Override
    public void saveTutor(AttachmentTutorDTO attachmentTutorDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        List<Attachment> attachments = attachmentTutorDTO.getUrls()
                .stream()
                .map(url -> Attachment.builder()
                        .url(url)
                        .entityType(EntityType.TUTOR)
                        .entityId(tutor.getId())
                        .build()
                )
                .collect(Collectors.toList());
        attachmentRepository.saveAll(attachments);
    }
}

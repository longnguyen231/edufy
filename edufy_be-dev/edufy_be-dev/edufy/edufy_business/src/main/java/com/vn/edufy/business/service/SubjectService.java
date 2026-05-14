package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectCreateRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectSearchRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectUpdateRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectViewDTO;
import com.vn.edufy.business.dto.subject.SubjectAdminResponseDTO;
import com.vn.edufy.business.dto.subject.SubjectMetrics;
import com.vn.edufy.business.dto.subject.SubjectSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface SubjectService {
    SubjectAdminResponseDTO createAdminSubject(AdminSubjectCreateRequestDTO request);
    SubjectAdminResponseDTO updateAdminSubject(String id, AdminSubjectUpdateRequestDTO request);

    Subject createSubject(Subject subject);
    Subject updateSubject(String id, Subject subject);
    RecycleBinRecord deleteSubject(String id, DeletionMetadataDTO metadata);

    List<Subject> getAllSubjects();

    Page<Subject> search(SubjectSearchCriteria criteria, Pageable pageable);
    Page<AdminSubjectViewDTO> searchWithMetrics(SubjectSearchCriteria criteria, Pageable pageable);
    AdminSubjectViewDTO toAdminView(Subject subject);
    Page<SubjectAdminResponseDTO> searchAdminSubjects(AdminSubjectSearchRequestDTO request);

    Subject getById(String id);

    SubjectMetrics getMetrics(String subjectId);

    byte[] exportSubjects(SubjectSearchCriteria criteria);
    byte[] exportSubjects(AdminSubjectSearchRequestDTO request);
}

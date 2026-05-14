package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.grade.AdminGradeResponseDTO;
import com.vn.edufy.business.dto.grade.AdminGradeViewDTO;
import com.vn.edufy.business.dto.grade.GradeMetrics;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface GradeService {
    Grade createGrade(Grade grade);
    Grade updateGrade(String id, Grade grade);
    RecycleBinRecord deleteGrade(String id, DeletionMetadataDTO metadata);
    RecycleBinRecord deleteGrade(String id, String module, String reason, String deletedBy);
    Grade getById(String id);
    Page<Grade> search(String keyword, Pageable pageable);
    Page<AdminGradeViewDTO> searchWithMetrics(String keyword, Pageable pageable);
    AdminGradeViewDTO toAdminView(Grade grade);
    Page<AdminGradeResponseDTO> searchAdmin(String keyword, int page, int size, String sort);
    AdminGradeResponseDTO toAdminResponse(Grade grade);
    AdminGradeResponseDTO toAdminResponse(AdminGradeViewDTO view);
    GradeMetrics getMetrics(String gradeId);
    byte[] exportGrades(String keyword);
}

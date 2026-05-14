package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.dto.tutor.TutorApplicationAdminResponse;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.TutorApplicationAdminRepository;
import com.vn.edufy.business.service.TutorApplicationAdminService;
import java.util.ArrayList;
import java.util.List;

import com.vn.edufy.common.enums.attachment.EntityType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TutorApplicationAdminServiceImpl implements TutorApplicationAdminService {

    private final TutorApplicationAdminRepository tutorApplicationAdminRepository;
    private final ExcelExportPort excelExportPort;
    private final AttachmentRepository attachmentRepository;

    @Override
    public List<TutorApplicationAdminResponse> findAll() {
        return tutorApplicationAdminRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public byte[] exportAll() {
        List<TutorApplication> apps = tutorApplicationAdminRepository.findAll();
        List<List<Object>> rows = new ArrayList<>();
        for (TutorApplication app : apps) {
            List<Object> row = new ArrayList<>();
            row.add(app.getId());
            row.add(app.getFirstName());
            row.add(app.getLastName());
            row.add(app.getEmail());
            row.add(app.getPhone());
            row.add(app.getAddress());
            row.add(app.getGender());
            row.add(app.getExperience());
            row.add(app.getStrength());
            row.add(app.getWeakness());
            row.add(app.getCertificate());
            row.add(app.getStatus() != null ? app.getStatus().name() : null);
            row.add(app.getSubmittedAt());
            rows.add(row);
        }

        var columns = List.of(
                ExcelExportPort.Column.builder().header("ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("First Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Last Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Email").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Phone").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Address").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Gender").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Experience").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Strength").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Weakness").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Certificate").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Submitted At").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        return excelExportPort.exportRevenueReport(
                ExcelExportPort.ExcelExportRequest.builder()
                        .fileName("tutor_applications.xlsx")
                        .sheetName("Tutor Applications")
                        .title("Báo cáo hồ sơ gia sư")
                        .companyName("Edufy")
                        .reportPeriod("Tất cả thời gian")
                        .columns(columns)
                        .rows(new ArrayList<>(rows))
                        .build()
        );
    }

    private TutorApplicationAdminResponse toResponse(TutorApplication app) {
        if (app == null) {
            return null;
        }
        return new TutorApplicationAdminResponse(
                app.getId(),
                app.getFirstName(),
                app.getLastName(),
                app.getEmail(),
                app.getPhone(),
                app.getAddress(),
                app.getGender(),
                app.getExperience(),
                app.getStrength(),
                app.getWeakness(),
                app.getStatus() != null ? app.getStatus().name() : null,
                app.getSubmittedAt() != null ? app.getSubmittedAt().toString() : null,
                attachmentRepository.findByEntityIdAndType(app.getId(), EntityType.TUTOR_APPLICATION).stream().map(Attachment::getUrl).toList()
        );
    }
}

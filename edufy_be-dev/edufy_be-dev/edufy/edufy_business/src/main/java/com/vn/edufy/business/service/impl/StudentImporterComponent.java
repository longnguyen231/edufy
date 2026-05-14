package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.edufy.business.config.AwsPersonalizeProperties;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.repository.StudentSubjectRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.services.personalizeevents.PersonalizeEventsClient;
import software.amazon.awssdk.services.personalizeevents.model.PersonalizeEventsException;
import software.amazon.awssdk.services.personalizeevents.model.PutUsersRequest;
import software.amazon.awssdk.services.personalizeevents.model.User;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class StudentImporterComponent {

    private final AwsPersonalizeProperties personalizeProperties;
    private final PersonalizeEventsClient personalizeEventsClient;
    private final StudentSubjectRepository studentSubjectRepository;
    private final SubjectRepository subjectRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public void insert(Student student) {
        if (student == null || !StringUtils.hasText(student.getId())) {
            return;
        }

        String userDatasetArn = personalizeProperties.getUserDatasetArn();
        if (!StringUtils.hasText(userDatasetArn)) {
            log.warn("Skip inserting student into Personalize user dataset because userDatasetArn is not configured");
            return;
        }

        try {
            User user = User.builder()
                    .userId(student.getId())
                    .properties(buildPropertiesJson(student))
                    .build();

            PutUsersRequest request = PutUsersRequest.builder()
                    .datasetArn(userDatasetArn)
                    .users(user)
                    .build();

            personalizeEventsClient.putUsers(request);
            log.info("Inserted student {} into Personalize user dataset", student.getId());
        } catch (PersonalizeEventsException e) {
            log.error("Failed to insert student {} into Personalize user dataset: {}", student.getId(),
                    e.awsErrorDetails().errorMessage());
            throw e;
        }
    }

    private String getGradeNameById(String studentId) {
        Set<String> gradeIds = subjectRepository.getGradeIdsByStudentId(studentId);
        return String.join("|", gradeIds);
    }

    private String getSubjectNamesById(String studentId) {
        Set<String> subjectIds = studentSubjectRepository.getSubjectIds(studentId);
        return String.join("|", subjectIds);
    }

    private String buildPropertiesJson(Student student) {
        Map<String, Object> properties = new HashMap<>();
        String currentGrade = getGradeNameById(student.getId());
        String targetSubjects = getSubjectNamesById(student.getId());
        properties.put("CURRENT_GRADE", currentGrade);
        properties.put("TARGET_SUBJECTS", targetSubjects);
        properties.put("CITY", "");
        properties.put("TARGET_EXAM", "");
        properties.put("ACCOUNT_CREATED_AT", Instant.now().getEpochSecond());
        try {
            return objectMapper.writeValueAsString(properties);
        } catch (Exception e) {
            log.warn("Failed to serialize student properties for Personalize; falling back to empty {}", student.getId(), e);
            return "{}";
        }
    }
}

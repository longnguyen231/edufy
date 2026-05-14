package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.edufy.business.config.AwsPersonalizeProperties;
import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.GradeRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.personalizeevents.PersonalizeEventsClient;
import software.amazon.awssdk.services.personalizeevents.model.Item;
import software.amazon.awssdk.services.personalizeevents.model.PersonalizeEventsException;
import software.amazon.awssdk.services.personalizeevents.model.PutItemsRequest;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class TutorImporterComponent {

    private final AwsPersonalizeProperties personalizeProperties;
    private final PersonalizeEventsClient personalizeEventsClient;
    private final SubjectRepository subjectRepository;
    private final GradeRepository gradeRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private List<String> getAllSubjects(String tutorId) {
        return subjectRepository.getSubjectsByTutorId(tutorId).stream()
                .map(Subject::getName)
                .toList();
    }

    private String getGrade(String tutorId) {
        return gradeRepository.getGradeByTutorId(tutorId)
                .map(Grade::getName)
                .orElse("");
    }

    public void insert(Tutor tutor) {
        String itemDatasetArn = personalizeProperties.getItemDatasetArn();
        var grade = getGrade(tutor.getId());
        var subjects = getAllSubjects(tutor.getId());
        Map<String, Object> properties = new HashMap<>();
        properties.put("SUBJECTS", String.join("|", subjects));
        properties.put("GRADES", grade);
        properties.put("CITY", defaultString(tutor.getAddress()));
        properties.put("PRICE_AVG", defaultInteger(tutor.getPriceAvg()));
        properties.put("EXPERIENCE_YEAR", defaultInteger(tutor.getExperienceYear()));
        properties.put("DESCRIPTION", defaultString(tutor.getDescription()));
        properties.put("SUBSCRIPTION_TIER", defaultString(tutor.getSubscriptionTier()));
        properties.put("BOOST_WEIGHT", defaultInteger(tutor.getSubscriptionBoostWeight()));
        properties.put("AVG_RATING", defaultDouble(tutor.getAverageRating()));
        properties.put("FEEDBACK_COUNT", defaultLong(tutor.getReviewCount()));
        properties.put("CREATION_TIMESTAMP", Instant.now().getEpochSecond());

        try {
            String propertiesJson = objectMapper.writeValueAsString(properties);
            Item item = Item.builder()
                    .itemId(tutor.getId())
                    .properties(propertiesJson)
                    .build();

            PutItemsRequest request = PutItemsRequest.builder()
                    .datasetArn(itemDatasetArn)
                    .items(item)
                    .build();

            personalizeEventsClient.putItems(request);
            log.info("Inserted tutor {} into Personalize item dataset", tutor.getId());
        } catch (PersonalizeEventsException e) {
            log.error("Failed to insert tutor {} into Personalize item dataset: {}", tutor.getId(), e.awsErrorDetails().errorMessage());
            throw e;
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }

    }

    private String defaultString(String value) {
        return value == null ? "" : value;
    }

    private Integer defaultInteger(Integer value) {
        return value == null ? 0 : value;
    }

    private Double defaultDouble(Double value) {
        return value == null ? 0.0 : value;
    }

    private Long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

}

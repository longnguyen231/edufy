//package com.vn.edufy.worker.runner;
//
//import com.vn.edufy.business.config.AwsPersonalizeProperties;
//import com.vn.edufy.worker.config.PersonalizeSolutionUpdateProperties;
//import lombok.RequiredArgsConstructor;
//import lombok.extern.slf4j.Slf4j;
//import org.springframework.boot.CommandLineRunner;
//import org.springframework.stereotype.Component;
//import org.springframework.util.CollectionUtils;
//import org.springframework.util.StringUtils;
//import org.springframework.util.StopWatch;
//import software.amazon.awssdk.services.personalize.PersonalizeClient;
//import software.amazon.awssdk.services.personalize.model.*;
//
//import java.util.List;
//import java.util.Objects;
//import java.util.stream.Stream;
//
//@Component
//@RequiredArgsConstructor
//@Slf4j
//public class PersonalizeSolutionUpdaterRunner implements CommandLineRunner {
//
//    private final PersonalizeClient personalizeClient;
//    private final AwsPersonalizeProperties personalizeProperties;
//    private final PersonalizeSolutionUpdateProperties updateProperties;
//
//    @Override
//    public void run(String... args) {
//        List<String> solutionArns = collectSolutionArns();
//        if (solutionArns.isEmpty()) {
//            log.error("Cannot update Personalize solutions because no solution ARN is configured (expected aws.personalize.up-solution-arn and/or aws.personalize.pr-solution-arn)");
//            return;
//        }
//
//        List<EventParameters> eventParameters = buildEventParameters();
//        if (eventParameters.isEmpty()) {
//            log.warn("No valid event parameters defined for Personalize solution update. Nothing to do.");
//            return;
//        }
//
//        EventsConfig eventsConfig = EventsConfig.builder()
//                .eventParametersList(eventParameters)
//                .build();
//
//        SolutionUpdateConfig updateConfig = SolutionUpdateConfig.builder()
//                .eventsConfig(eventsConfig)
//                .build();
//
//        solutionArns.forEach(solutionArn -> triggerUpdate(solutionArn, updateConfig));
//    }
//
//    private List<EventParameters> buildEventParameters() {
//        if (updateProperties == null || CollectionUtils.isEmpty(updateProperties.getEvents())) {
//            return List.of();
//        }
//        return updateProperties.getEvents().stream()
//                .map(event -> {
//                    if (event == null || !StringUtils.hasText(event.getEventType())) {
//                        log.warn("Skip invalid event weight configuration: {}", event);
//                        return null;
//                    }
//                    if (event.getWeight() == null) {
//                        log.warn("Skip event {} because weight is not set", event.getEventType());
//                        return null;
//                    }
//                    EventParameters.Builder builder = EventParameters.builder()
//                            .eventType(event.getEventType())
//                            .weight(event.getWeight());
//                    if (event.getEventValueThreshold() != null) {
//                        builder.eventValueThreshold(event.getEventValueThreshold());
//                    }
//                    return builder.build();
//                })
//                .filter(Objects::nonNull)
//                .toList();
//    }
//
//    private List<String> collectSolutionArns() {
//        return Stream.of(
//                        personalizeProperties.getUpSolutionArn(),
//                        personalizeProperties.getPrSolutionArn())
//                .filter(StringUtils::hasText)
//                .distinct()
//                .toList();
//    }
//
//    private void triggerUpdate(String solutionArn, SolutionUpdateConfig updateConfig) {
//        UpdateSolutionRequest request = UpdateSolutionRequest.builder()
//                .solutionArn(solutionArn)
//                .solutionUpdateConfig(updateConfig)
//                .build();
//
//        try {
//            StopWatch sw = new StopWatch();
//            sw.start();
//            UpdateSolutionResponse response = personalizeClient.updateSolution(request);
//            sw.stop();
//            log.info("Triggered AWS Personalize solution update. solutionArn={} took {} ms", response.solutionArn(), sw.getTotalTimeMillis());
//        } catch (PersonalizeException ex) {
//            log.error("Failed to update Personalize solution {}", solutionArn, ex);
//        }
//    }
//}

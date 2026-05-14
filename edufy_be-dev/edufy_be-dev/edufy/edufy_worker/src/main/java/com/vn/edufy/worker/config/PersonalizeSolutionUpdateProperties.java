package com.vn.edufy.worker.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.personalize.tools.solution-update")
public class PersonalizeSolutionUpdateProperties {

    private List<EventWeight> events = new ArrayList<>();

    @Getter
    @Setter
    public static class EventWeight {
        private String eventType;
        private Double weight;
        private Double eventValueThreshold;
    }
}

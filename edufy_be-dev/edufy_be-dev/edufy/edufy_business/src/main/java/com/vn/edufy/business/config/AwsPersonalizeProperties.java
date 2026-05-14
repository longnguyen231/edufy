package com.vn.edufy.business.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Map;

@ConfigurationProperties(prefix = "aws.personalize")
@Getter
@Setter
public class AwsPersonalizeProperties {
    private String region;
    private String accessKeyId;
    private String secretAccessKey;
    private String sessionToken;
    private String roleArn;
    private String datasetGroupArn;
    private String interactionDatasetArn;
    private String itemDatasetArn;
    private String userDatasetArn;
    private String filterArn;
    private String templateBucket;
    private String trackingId;
    private String eventTrackerArn;
    private Map<String, String> upCampaignArn;
    private Map<String, String> prCampaignArn;
    private Map<String, String> upSolutionArn;
    private Map<String, String> prSolutionArn;
}

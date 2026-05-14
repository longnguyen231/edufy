package com.vn.edufy.infrastructure.repository;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.edufy.business.repository.ProfanityRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.io.InputStream;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Repository
@Slf4j
@RequiredArgsConstructor
public class ProfanityRepositoryImpl implements ProfanityRepository {

    private static final String DEFAULT_RESOURCE_PATH = "classpath:profanity/profanity-list.json";

    private final ObjectMapper objectMapper;
    private final ResourceLoader resourceLoader;

    @Value("${chat.profanity.resource-path:" + DEFAULT_RESOURCE_PATH + "}")
    private String profanityResourcePath;

    private Set<String> cachedProfanities;

    @Override
    public synchronized Set<String> getProfanities() {
        if (cachedProfanities == null) {
            cachedProfanities = loadProfanities();
        }
        return cachedProfanities;
    }

    private Set<String> loadProfanities() {
        Resource resource = resourceLoader.getResource(profanityResourcePath);
        try (InputStream inputStream = resource.getInputStream()) {
            ProfanityPayload payload = objectMapper.readValue(inputStream, ProfanityPayload.class);
            if (payload == null || CollectionUtils.isEmpty(payload.getBadWords())) {
                return Set.of();
            }
            Set<String> normalized = new LinkedHashSet<>();
            for (String word : payload.getBadWords()) {
                if (!StringUtils.hasText(word)) {
                    continue;
                }
                normalized.add(word.trim().toLowerCase(Locale.ROOT));
            }
            return Set.copyOf(normalized);
        } catch (IOException e) {
            log.error("Failed to load profanities from {}", profanityResourcePath, e);
            throw new IllegalStateException("Unable to load profanity list", e);
        }
    }

    private static class ProfanityPayload {
        private List<String> badWords;

        public List<String> getBadWords() {
            return badWords;
        }

        public void setBadWords(List<String> badWords) {
            this.badWords = badWords;
        }
    }
}

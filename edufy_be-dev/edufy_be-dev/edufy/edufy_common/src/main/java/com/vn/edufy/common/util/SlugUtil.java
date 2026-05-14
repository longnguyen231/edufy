package com.vn.edufy.common.util;

import java.text.Normalizer;

public final class SlugUtil {

    private SlugUtil() {
    }

    public static String slugify(String input) {
        if (input == null) {
            return null;
        }
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "")
                .trim();
        if (normalized.isEmpty()) {
            normalized = Long.toHexString(System.currentTimeMillis());
        }
        return normalized;
    }
}

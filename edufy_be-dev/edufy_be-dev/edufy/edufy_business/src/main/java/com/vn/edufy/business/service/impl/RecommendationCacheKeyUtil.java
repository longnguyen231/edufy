package com.vn.edufy.business.service.impl;

import com.vn.edufy.common.enums.aws.Placement;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Map;
import java.util.TreeMap;

public final class RecommendationCacheKeyUtil {

    private static final String SEPARATOR = "|";

    private RecommendationCacheKeyUtil() {
        // utility class
    }

    /**
     * Build cache key từ userId, placement và params (filter/search/paging…)
     *
     * @param userId    id user (hoặc sessionId nếu chưa login)
     * @param placement vị trí khối recommend, ví dụ: "HOME_UP", "SEARCH_PR", "TUTOR_DETAIL_RECO"
     * @param params    map các tham số ảnh hưởng tới kết quả (q, city, grade, page, size,…)
     */
    public static String buildCacheKey(String userId,
                                       Placement placement,
                                       Map<String, String> params) {
        String normalized = normalizeParams(params);
        String paramsHash = sha256Hex(normalized);
        return safe(userId) + SEPARATOR + safe(placement.name()) + SEPARATOR + paramsHash;
    }

    /**
     * Overload để dùng được với Map<String, ?> cho tiện.
     */
    public static String buildCacheKey(String userId,
                                       Placement placement,
                                       Map<String, ?> params,
                                       boolean convertNonStringValues) {
        if (!convertNonStringValues) {
            // cố tình ép sang Map<String, String> nếu bạn đã chắc type
            @SuppressWarnings("unchecked")
            Map<String, String> casted = (Map<String, String>) params;
            return buildCacheKey(userId, placement, casted);
        }

        // convert value != String sang String bằng toString()
        TreeMap<String, String> stringParams = new TreeMap<>();
        if (params != null) {
            for (Map.Entry<String, ?> e : params.entrySet()) {
                if (e.getKey() == null || e.getValue() == null) {
                    continue;
                }
                stringParams.put(e.getKey(), e.getValue().toString());
            }
        }
        return buildCacheKey(userId, placement, stringParams);
    }

    /**
     * Chuẩn hoá params:
     * - Sort key theo alphabet (dùng TreeMap)
     * - Bỏ key/value null
     * - Join thành "k1=v1&k2=v2"
     */
    private static String normalizeParams(Map<String, String> params) {
        if (params == null || params.isEmpty()) {
            return "";
        }

        // TreeMap để đảm bảo thứ tự key ổn định
        TreeMap<String, String> sorted = new TreeMap<>();
        for (Map.Entry<String, String> e : params.entrySet()) {
            if (e.getKey() == null || e.getValue() == null) {
                continue;
            }
            sorted.put(e.getKey(), e.getValue());
        }

        StringBuilder sb = new StringBuilder();
        boolean first = true;
        for (Map.Entry<String, String> e : sorted.entrySet()) {
            if (!first) {
                sb.append('&');
            } else {
                first = false;
            }
            sb.append(e.getKey())
                    .append('=')
                    .append(e.getValue());
        }
        return sb.toString();
    }

    /**
     * Hash SHA-256 trả về hex string, dùng để key ngắn gọn.
     */
    private static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] bytes = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return toHex(bytes);
        } catch (NoSuchAlgorithmException e) {
            // trường hợp cực hiếm, SHA-256 luôn có trong JVM chuẩn
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            String hex = Integer.toHexString(b & 0xff);
            if (hex.length() == 1) {
                sb.append('0');
            }
            sb.append(hex);
        }
        return sb.toString();
    }

    private static String safe(String s) {
        return s == null ? "" : s;
    }
}

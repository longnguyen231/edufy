package com.vn.edufy.application.mapper.admin;

import com.vn.edufy.application.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.mapstruct.Mapper;
import org.springframework.data.domain.Sort;
import org.springframework.util.CollectionUtils;

@Mapper(componentModel = "spring")
public interface AdminSessionSearchMapper {

    default AdminSessionSearchCriteriaDTO enrichCriteria(AdminSessionSearchCriteriaDTO criteria,
                                                         String keyword,
                                                         LocalDate dateFrom,
                                                         LocalDate dateTo,
                                                         List<String> statusParams,
                                                         List<String> tutorIdsLegacy,
                                                         List<String> studentIdsLegacy,
                                                         List<String> paymentStatusParams) {
        if (criteria.getKeyword() == null && keyword != null) {
            criteria.setKeyword(keyword);
        }
        if (criteria.getDateFrom() == null) {
            criteria.setDateFrom(dateFrom);
        }
        if (criteria.getDateTo() == null) {
            criteria.setDateTo(dateTo);
        }
        if (CollectionUtils.isEmpty(criteria.getTutorIds()) && !CollectionUtils.isEmpty(tutorIdsLegacy)) {
            criteria.setTutorIds(Set.copyOf(tutorIdsLegacy));
        }
        if (CollectionUtils.isEmpty(criteria.getStudentIds()) && !CollectionUtils.isEmpty(studentIdsLegacy)) {
            criteria.setStudentIds(Set.copyOf(studentIdsLegacy));
        }
        criteria.setStatuses(normalizeStatuses(criteria.getStatuses(), statusParams));
        criteria.setPaymentStatuses(normalizePaymentStatuses(criteria.getPaymentStatuses(), criteria.getPaymentStatus(), paymentStatusParams));
        return criteria;
    }

    default Sort toSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sort.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }

    private Set<String> normalizeStatuses(Set<String> existing, List<String> aliases) {
        Set<String> result = existing == null ? Set.of() : existing;
        if (!CollectionUtils.isEmpty(aliases)) {
            result = Set.copyOf(aliases);
        }
        if (CollectionUtils.isEmpty(result)) {
            return result;
        }
        return result.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(this::mapLegacyStatus)
                .collect(Collectors.toSet());
    }

    private String mapLegacyStatus(String status) {
        if (status == null) return null;
        String normalized = status.trim().toUpperCase();
        return switch (normalized) {
            case "BOOKED" -> "PENDING";
            case "READY", "IN_PROGRESS" -> "CONFIRMED";
            case "REFUNDED" -> "CANCELLED";
            default -> normalized;
        };
    }

    private Set<String> normalizePaymentStatuses(Set<String> existing, String single, List<String> params) {
        Set<String> values = existing == null ? Set.of() : existing;
        if (!CollectionUtils.isEmpty(params)) {
            values = Set.copyOf(params);
        } else if (values.isEmpty() && single != null) {
            values = Set.of(single);
        }
        if (CollectionUtils.isEmpty(values)) {
            return values;
        }
        return values.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(this::mapLegacyPaymentStatus)
                .collect(Collectors.toSet());
    }

    private String mapLegacyPaymentStatus(String status) {
        if (status == null) return null;
        String normalized = status.trim().toUpperCase();
        return switch (normalized) {
            case "PARTIAL" -> "PARTIALLY_REFUND_PENDING";
            case "REFUNDING" -> "REFUND_PENDING";
            default -> normalized;
        };
    }
}

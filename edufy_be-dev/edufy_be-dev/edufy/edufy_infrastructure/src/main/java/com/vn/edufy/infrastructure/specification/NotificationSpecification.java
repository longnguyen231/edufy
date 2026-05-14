package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.infrastructure.entity.NotificationSql;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;

public class NotificationSpecification {
    public static Specification<NotificationSql> forReceiver(String receiverId) {
        return (Root<NotificationSql> root, CriteriaQuery<?> query, CriteriaBuilder builder) ->
                builder.and(
                        builder.equal(root.get("receiverId"), receiverId),
                        builder.isFalse(root.get("isDeleted"))
                );
    }
}

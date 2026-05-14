package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.news.AdminNewsFilterDTO;
import com.vn.edufy.business.dto.news.PublicNewsFilterDTO;
import com.vn.edufy.common.enums.news.NewsStatus;
import com.vn.edufy.infrastructure.entity.NewsSql;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public final class NewsSpecification {

    private NewsSpecification() {
    }

    public static Specification<NewsSql> buildAdminSpecification(AdminNewsFilterDTO filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.isFalse(root.get("isDeleted")));

            if (filter != null) {
                if (StringUtils.hasText(filter.getKeyword())) {
                    String keyword = "%" + filter.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("title")), keyword),
                            cb.like(cb.lower(root.get("summary")), keyword)
                    ));
                }

                if (filter.getStatus() != null) {
                    predicates.add(cb.equal(root.get("status"), filter.getStatus()));
                }

                if (filter.getIsFeatured() != null) {
                    predicates.add(cb.equal(root.get("isFeatured"), filter.getIsFeatured()));
                }

                if (filter.getFromPublishedAt() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("publishedAt"), filter.getFromPublishedAt()));
                }

                if (filter.getToPublishedAt() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("publishedAt"), filter.getToPublishedAt()));
                }

                if (StringUtils.hasText(filter.getAuthorId())) {
                    predicates.add(cb.equal(root.get("authorId"), filter.getAuthorId()));
                }
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<NewsSql> buildPublicSpecification(PublicNewsFilterDTO filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.equal(root.get("status"), NewsStatus.PUBLISHED));
            predicates.add(cb.isFalse(root.get("isDeleted")));

            if (filter != null) {
                if (StringUtils.hasText(filter.getKeyword())) {
                    String keyword = "%" + filter.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("title")), keyword),
                            cb.like(cb.lower(root.get("summary")), keyword)
                    ));
                }

                if (filter.getIsFeatured() != null) {
                    predicates.add(cb.equal(root.get("isFeatured"), filter.getIsFeatured()));
                }

                if (filter.getFromPublishedAt() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("publishedAt"), filter.getFromPublishedAt()));
                }

                if (filter.getToPublishedAt() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("publishedAt"), filter.getToPublishedAt()));
                }
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}

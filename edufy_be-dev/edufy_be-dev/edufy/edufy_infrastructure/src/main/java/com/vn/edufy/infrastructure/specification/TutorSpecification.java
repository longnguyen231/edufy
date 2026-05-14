package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.tutor.TutorFilterDTO;
import com.vn.edufy.infrastructure.entity.FavouriteTutorSql;
import com.vn.edufy.infrastructure.entity.SessionSql;
import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.entity.TutorSubjectSql;
import com.vn.edufy.common.enums.session.Status;
import jakarta.persistence.criteria.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;


@Slf4j
public class TutorSpecification {

    public static Specification<TutorSql> filterByNameContaining(String name) {
        return (root, query, cb) -> {
            if (name == null || name.isBlank()) {
                return cb.conjunction();
            }
            String search = name.toLowerCase().trim().replaceAll("\\s+", " ");
            if (search.isEmpty()) {
                return cb.conjunction();
            }
            String[] terms = search.split(" ");
            Expression<String> firstNameExpr = cb.lower(root.get("firstName"));
            Expression<String> lastNameExpr = cb.lower(root.get("lastName"));
            Expression<String> fullNameExpr = cb.lower(
                    cb.concat(
                            cb.concat(root.get("firstName"), " "),
                            root.get("lastName")
                    )
            );
            List<Predicate> termPredicates = new ArrayList<>();
            for (String term : terms) {
                if (term.isBlank()) {
                    continue;
                }
                String keyword = "%" + term + "%";
                Predicate perTerm = cb.or(
                        cb.like(firstNameExpr, keyword),
                        cb.like(lastNameExpr, keyword),
                        cb.like(fullNameExpr, keyword)
                );
                termPredicates.add(perTerm);
            }
            if (termPredicates.isEmpty()) {
                return cb.conjunction();
            }
            return cb.and(termPredicates.toArray(new Predicate[0]));
        };
    }


    public static Specification<TutorSql> filterByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            if (minPrice == null && maxPrice == null) {
                return cb.conjunction();
            }
            if(query == null) {
                return cb.conjunction();
            }
            Subquery<String> sub = query.subquery(String.class);
            Root<SessionSql> s = sub.from(SessionSql.class);

            List<Predicate> predicates = new ArrayList<>();

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(s.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(s.get("price"), maxPrice));
            }

            sub.select(s.get("tutorId"))
                    .where(predicates.toArray(new Predicate[0]));
            return root.get("id").in(sub);
        };
    }

    public static Specification<TutorSql> filterBySubjectId(String subjectId) {
        return (root, query, cb) -> {
            if (subjectId == null || subjectId.isBlank() || query == null) {
                return cb.conjunction();
            }
            Subquery<String> sub = query.subquery(String.class);
            Root<TutorSubjectSql> ts = sub.from(TutorSubjectSql.class);
            sub.select(ts.get("tutorId"))
                    .where(cb.equal(ts.get("subjectId"), subjectId));
            return root.get("id").in(sub);
        };
    }

    public static Specification<TutorSql> filterBySessionTime(
            LocalDate date, LocalTime startHour, LocalTime endHour
    ) {
        return (root, query, cb) -> {
            query.distinct(true);
            LocalDate now = LocalDate.now();
            LocalDate targetStartDate = (date == null) ? now.with(DayOfWeek.MONDAY) : date;
            LocalDate targetEndDate = (date == null) ? now.with(DayOfWeek.SUNDAY) : date;
            Subquery<String> hasSessionSub = query.subquery(String.class);
            Root<SessionSql> s = hasSessionSub.from(SessionSql.class);
            List<Predicate> sessionPreds = new ArrayList<>();
            sessionPreds.add(cb.between(s.get("date"), targetStartDate, targetEndDate));
            if (startHour != null)
                sessionPreds.add(cb.greaterThanOrEqualTo(s.get("startHour"), startHour));
            if (endHour != null)
                sessionPreds.add(cb.lessThanOrEqualTo(s.get("endHour"), endHour));
            hasSessionSub.select(s.get("tutorId")).where(sessionPreds.toArray(new Predicate[0]));
            Subquery<String> allSessionSub = query.subquery(String.class);
            Root<SessionSql> allS = allSessionSub.from(SessionSql.class);
            allSessionSub.select(allS.get("tutorId"));

            Predicate hasSession = root.get("id").in(hasSessionSub);
            Predicate noSessionEver = cb.not(root.get("id").in(allSessionSub));

            Expression<Integer> priorityExpr = cb.<Integer>selectCase()
                    .when(hasSession, 3)
                    .when(root.get("id").in(allSessionSub), 2)
                    .when(noSessionEver, 1)
                    .otherwise(0);
            query.orderBy(
                    cb.desc(priorityExpr),
                    cb.desc(root.get("createdDate"))
            );
            return cb.conjunction();
        };
    }

    public static Specification<TutorSql> filterByFavouriteStudent(String studentId) {
        return (root, query, cb) -> {
            if (studentId == null || studentId.isBlank() || query == null) {
                return cb.conjunction();
            }
            Subquery<String> subquery = query.subquery(String.class);
            Root<FavouriteTutorSql> fav = subquery.from(FavouriteTutorSql.class);

            subquery.select(fav.get("tutorId"))
                    .where(
                            cb.equal(fav.get("studentId"), studentId),
                            cb.isFalse(fav.get("isDeleted"))
                    );
            return root.get("id").in(subquery);
        };
    }

    public static Specification<TutorSql> isNotDeleted() {
        return (root, query, cb) -> cb.equal(root.get("isDeleted"), false);
    }

    public static Specification<TutorSql> isVerified() {
        return (root, query, cb) -> cb.equal(root.get("isVerified"), true);
    }

    public static Specification<TutorSql> buildSpecification(TutorFilterDTO filter) {
        if (filter == null) {
            return isNotDeleted().and(isVerified());
        }
        Specification<TutorSql> spec = isNotDeleted().and(isVerified());
        spec = spec.and(filterByNameContaining(filter.getName()));
        spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        spec = spec.and(filterBySessionTime(
                filter.getDate(),
                filter.getStartHour(),
                filter.getEndHour()
        ));
        spec = spec.and(filterByPriceBetween(
                filter.getMinPrice(),
                filter.getMaxPrice()
        ));
        return spec;
    }
    public static Specification<TutorSql> buildSpecification(TutorFilterDTO filter, String studentId) {
        Specification<TutorSql> spec = isNotDeleted().and(isVerified());
        if (filter != null) {
            spec = spec.and(filterByNameContaining(filter.getName()));
            spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        }
        spec = spec.and(filterByFavouriteStudent(studentId));
        return spec;
    }

    public static Specification<TutorSql> hasCompletedSessionsBetween(LocalDate startDate, LocalDate endDate) {
        return (root, query, cb) -> {
            if (query == null || startDate == null || endDate == null) {
                return cb.conjunction();
            }
            Subquery<String> subquery = query.subquery(String.class);
            Root<SessionSql> sessionRoot = subquery.from(SessionSql.class);
            Predicate notDeleted = cb.isFalse(sessionRoot.get("isDeleted"));
            Predicate statusCompleted = cb.equal(sessionRoot.get("status"), Status.COMPLETED);
            Predicate betweenDates = cb.between(sessionRoot.get("date"), startDate, endDate);
            subquery.select(sessionRoot.get("tutorId"))
                    .where(cb.and(notDeleted, statusCompleted, betweenDates));
            return root.get("id").in(subquery);
        };
    }
}

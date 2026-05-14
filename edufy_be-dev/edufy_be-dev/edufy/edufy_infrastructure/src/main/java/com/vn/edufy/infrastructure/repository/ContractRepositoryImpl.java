package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.dto.contract.AdminContractSearchCriteriaDTO;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.infrastructure.jpa.ContractRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class ContractRepositoryImpl implements ContractRepository {

    private final ContractRepositorySql jpa;
    private final ContractSqlMapper mapper;

    @Override
    public Contract save(Contract contract) {
        var saved = jpa.save(mapper.toEntity(contract));
        return mapper.toDomain(saved);
    }

    @Override
    public Optional<Contract> findById(String id) {
        return jpa.findActiveContractById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<Contract> findByTutorIdAndContractTemplateIdAndContractStatus(
            String tutorId,
            String templateId,
            String status
    ) {
        return jpa.findByTutorIdAndContractTemplateIdAndContractStatus(tutorId, templateId, status)
                .map(mapper::toDomain);
    }

    @Override
    public void flush() {
        jpa.flush();
    }

    @Override
    public boolean existsEffectiveContractForTutor(String tutorId, LocalDateTime now) {
        return jpa.existsEffectiveContractForTutor(tutorId, now);
    }

    @Override
    public Optional<Contract> findSignedContractByTutorId(String tutorId) {
        return jpa.findSignedContractByTutorId(tutorId)
                .map(mapper::toDomain);
    }

    @Override
    public Optional<Contract> findLatestByTutorIdAndContractStatus(String tutorId, String status) {
        return jpa.findFirstByTutorIdAndContractStatusAndIsDeletedFalseOrderByLastModifiedDateDesc(tutorId, status)
                .map(mapper::toDomain);
    }

    @Override
    public java.util.List<Contract> findEffectiveContractsForTutor(String tutorId, LocalDateTime now) {
        return jpa.findEffectiveContractsForTutor(tutorId, now)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    public Page<Contract> search(AdminContractSearchCriteriaDTO criteria, Pageable pageable) {
        Specification<com.vn.edufy.infrastructure.entity.ContractSql> spec = buildSpecification(criteria);
        return jpa.findAll(spec, pageable).map(mapper::toDomain);
    }

    private Specification<com.vn.edufy.infrastructure.entity.ContractSql> buildSpecification(AdminContractSearchCriteriaDTO criteria) {
        return (root, query, cb) -> {
            query.distinct(true);
            var predicates = new ArrayList<Predicate>();

            if (criteria != null) {
                if (criteria.getQuery() != null && !criteria.getQuery().isBlank()) {
                    String wildcard = "%" + criteria.getQuery().toLowerCase().trim() + "%";
                    Predicate titleLike = cb.like(cb.lower(root.get("title")), wildcard);
                    Predicate codeLike = cb.like(cb.lower(root.get("code")), wildcard);
                    predicates.add(cb.or(titleLike, codeLike));
                }

                if (criteria.getStatuses() != null && !criteria.getStatuses().isEmpty()) {
                    CriteriaBuilder.In<String> statusIn = cb.in(root.get("contractStatus"));
                    criteria.getStatuses().forEach(status -> statusIn.value(status.toLegacyValue()));
                    predicates.add(statusIn);
                }

                if (criteria.getCounterpartyId() != null && !criteria.getCounterpartyId().isBlank()) {
                    predicates.add(cb.equal(root.get("counterpartyId"), criteria.getCounterpartyId()));
                }

                if (criteria.getEffectiveFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("effectiveDate"), criteria.getEffectiveFrom()));
                }

                if (criteria.getEffectiveTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("effectiveDate"), criteria.getEffectiveTo()));
                }

                if (criteria.getExpiresFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("expiresAt"), criteria.getExpiresFrom()));
                }

                if (criteria.getExpiresTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("expiresAt"), criteria.getExpiresTo()));
                }

                if (criteria.getUpdatedFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("lastModifiedDate"), criteria.getUpdatedFrom()));
                }

                if (criteria.getUpdatedTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("lastModifiedDate"), criteria.getUpdatedTo()));
                }
            }

            if (criteria != null && criteria.getRenewable()) {
                predicates.add(buildLatestByTutorPredicate(root, query, cb, true));
            }

            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // Build a predicate to filter only the latest contract per tutor based on lastModifiedDate and optionally exclude draft status
    private Predicate buildLatestByTutorPredicate(Root<com.vn.edufy.infrastructure.entity.ContractSql> root,
                                                  jakarta.persistence.criteria.CriteriaQuery<?> query,
                                                  CriteriaBuilder cb,
                                                  boolean excludeDraftStatus) {
        Subquery<LocalDateTime> subquery = query.subquery(LocalDateTime.class);
        Root<com.vn.edufy.infrastructure.entity.ContractSql> subRoot = subquery.from(com.vn.edufy.infrastructure.entity.ContractSql.class);
        var lastModifiedPath = subRoot.<LocalDateTime>get("lastModifiedDate");
        var subPredicates = new ArrayList<Predicate>();
        subPredicates.add(cb.equal(subRoot.get("tutorId"), root.get("tutorId")));
        subPredicates.add(cb.isFalse(subRoot.get("isDeleted")));
        if (excludeDraftStatus) {
            subPredicates.add(cb.notEqual(subRoot.get("contractStatus"), ContractStatus.DRAFT.toLegacyValue()));
        }
        subquery.select(cb.greatest(lastModifiedPath));
        subquery.where(subPredicates.toArray(new Predicate[0]));

        Predicate latestMatch = cb.equal(root.get("lastModifiedDate"), subquery);
        if (excludeDraftStatus) {
            return cb.and(latestMatch, cb.notEqual(root.get("contractStatus"), ContractStatus.DRAFT.toLegacyValue()));
        }
        return latestMatch;
    }

}

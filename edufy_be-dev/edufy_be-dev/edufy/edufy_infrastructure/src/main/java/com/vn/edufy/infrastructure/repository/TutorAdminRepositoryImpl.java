package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.TutorAdminRepository;
import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.jpa.TutorRepositorySql;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public class TutorAdminRepositoryImpl implements TutorAdminRepository {

    private final TutorRepositorySql jpa;

    public TutorAdminRepositoryImpl(TutorRepositorySql jpa) {
        this.jpa = jpa;
    }

    @Override
    public boolean isTutorExistByEmail(String email) {
        return jpa.isTutorExistByEmail(email);
    }

    @Override
    public Tutor save(Tutor tutor) {
        TutorSql sql;
        if (tutor.getId() != null) {
            sql = jpa.findTutorById(tutor.getId()).orElseGet(TutorSql::new);
        } else {
            sql = new TutorSql();
        }

        sql.setUsername(tutor.getUsername());
        sql.setEmail(tutor.getEmail());
        sql.setFirstName(tutor.getFirstName());
        sql.setLastName(tutor.getLastName());
        sql.setDateOfBirth(tutor.getDateOfBirth());
        sql.setPhoneNumber(tutor.getPhoneNumber());
        sql.setAddress(tutor.getAddress());
        sql.setGender(tutor.getGender());
        sql.setDescription(tutor.getDescription());
        sql.setAvatar(tutor.getAvatar());
        sql.setCvUrl(tutor.getCvUrl());
        sql.setStatus(tutor.getStatus());
        sql.setBannedUntil(tutor.getBannedUntil());
        sql.setAccountId(tutor.getAccountId());
        sql.setIsVerified(tutor.isVerified());
        if (sql.getIsDeleted() == null) {
            sql.setIsDeleted(false);
        }

        TutorSql saved = jpa.save(sql);
        return mapToDomain(saved);
    }

    @Override
    public Optional<Tutor> findByEmail(String email) {
        return jpa.findTutorByEmail(email).map(this::mapToDomain);
    }

    private Tutor mapToDomain(TutorSql sql) {
        Tutor tutor = Tutor.builder()
                .username(sql.getUsername())
                .email(sql.getEmail())
                .firstName(sql.getFirstName())
                .lastName(sql.getLastName())
                .dateOfBirth(sql.getDateOfBirth())
                .phoneNumber(sql.getPhoneNumber())
                .address(sql.getAddress())
                .gender(sql.getGender())
                .description(sql.getDescription())
                .avatar(sql.getAvatar())
                .cvUrl(sql.getCvUrl())
                .status(sql.getStatus())
                .bannedUntil(sql.getBannedUntil())
                .verified(Boolean.TRUE.equals(sql.getIsVerified()))
                .accountId(sql.getAccountId())
                .build();
        tutor.setId(sql.getId());
        tutor.setCreatedDate(sql.getCreatedDate());
        tutor.setLastModifiedDate(sql.getLastModifiedDate());
        return tutor;
    }
}

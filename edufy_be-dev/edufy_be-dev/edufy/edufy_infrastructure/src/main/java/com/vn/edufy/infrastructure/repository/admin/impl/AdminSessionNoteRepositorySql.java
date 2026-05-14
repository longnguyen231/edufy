package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.dto.admin.AdminSessionNoteDTO;
import com.vn.edufy.business.repository.admin.AdminSessionNoteRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.util.Collections;
import java.util.List;

@Repository
public class AdminSessionNoteRepositorySql implements AdminSessionNoteRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<AdminSessionNoteDTO> listBySessionId(String sessionId) {
        // Placeholder implementation; should be replaced with actual JPQL/Criteria queries.
        return Collections.emptyList();
    }

    @Override
    public AdminSessionNoteDTO save(AdminSessionNoteDTO note) {
        // Placeholder implementation; should be replaced with actual persistence.
        return note;
    }

    @Override
    public void deleteById(String noteId) {
        // Placeholder implementation; should be replaced with actual delete.
    }
}

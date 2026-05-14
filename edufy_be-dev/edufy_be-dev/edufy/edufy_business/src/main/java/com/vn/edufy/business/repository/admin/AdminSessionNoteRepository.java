package com.vn.edufy.business.repository.admin;

import com.vn.edufy.business.dto.admin.AdminSessionNoteDTO;

import java.util.List;

public interface AdminSessionNoteRepository {
    List<AdminSessionNoteDTO> listBySessionId(String sessionId);
    AdminSessionNoteDTO save(AdminSessionNoteDTO note);
    void deleteById(String noteId);
}

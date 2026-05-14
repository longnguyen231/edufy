package com.vn.edufy.application.dto.response.tutor;

public class TutorApplicationResponseDTO {
    private String id;
    private String message;

    public TutorApplicationResponseDTO(String id, String message) {
        this.id = id;
        this.message = message;
    }

    public String getId() { return id; }
    public String getMessage() { return message; }
}

ALTER TABLE feedbacks
    ADD COLUMN session_id CHAR(36) NOT NULL AFTER student_id;
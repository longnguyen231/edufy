CREATE TABLE student_subjects (
    id CHAR(36) PRIMARY KEY,
    student_id CHAR(36) NOT NULL,
    subject_id CHAR(36) NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(36),
    last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_modified_by VARCHAR(36),
    CONSTRAINT fk_student_subject_student FOREIGN KEY (student_id) REFERENCES students(id),
    CONSTRAINT fk_student_subject_subject FOREIGN KEY (subject_id) REFERENCES subjects(id),
    CONSTRAINT uq_student_subject UNIQUE (student_id, subject_id, is_deleted)
);

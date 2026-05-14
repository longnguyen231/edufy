CREATE TABLE tutor_subjects (
id CHAR(36) PRIMARY KEY,
subject_id CHAR(36) NULL,
tutor_id CHAR(36) NULL,
is_deleted BOOLEAN DEFAULT FALSE,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
created_by VARCHAR(36),
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
last_modified_by VARCHAR(36),
CONSTRAINT fk_tutor_subject_subject FOREIGN KEY (subject_id) REFERENCES subjects(id),
CONSTRAINT fk_tutor_subject_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id)
);
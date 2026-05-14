CREATE TABLE feedbacks (
id CHAR(36) NOT NULL PRIMARY KEY,
content TEXT,
star DECIMAL(2,1) CHECK (star >= 0 AND star <= 5),
tutor_id CHAR(36) NOT NULL,
student_id CHAR(36) NOT NULL,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
created_by CHAR(36),
last_modified_by CHAR(36),
is_deleted BOOLEAN DEFAULT FALSE,
INDEX idx_tutor_id (tutor_id),
INDEX idx_student_id (student_id),
CONSTRAINT fk_feedback_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE,
CONSTRAINT fk_feedback_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);


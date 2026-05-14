CREATE TABLE favourite_tutors (
id CHAR(36) PRIMARY KEY,
tutor_id CHAR(36) NOT NULL,
student_id CHAR(36) NOT NULL,
created_date DATETIME NOT NULL,
last_modified_date DATETIME,
created_by VARCHAR(36),
last_modified_by VARCHAR(36),
is_deleted BOOLEAN DEFAULT FALSE,
CONSTRAINT fk_favourite_tutor
 FOREIGN KEY (tutor_id) REFERENCES tutors(id)
  ON UPDATE CASCADE
  ON DELETE CASCADE,
CONSTRAINT fk_favourite_student
 FOREIGN KEY (student_id) REFERENCES students(id)
  ON UPDATE CASCADE
  ON DELETE CASCADE
);

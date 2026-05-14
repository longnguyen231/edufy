create table
    tutor_application (
                          id char(36) not null primary key,
                          first_name varchar(100) not null,
                          last_name varchar(100) not null,
                          date_of_birth date not null,
                          gender enum ('MALE', 'FEMALE', 'OTHER') not null,
                          email varchar(255) not null,
                          phone varchar(50) not null,
                          address varchar(255) not null,
                          strength text null,
                          weakness text null,
                          experience text null,
                          certificate text null,
                          tutor_id varchar(36) null,
                          status enum ('PENDING', 'APPROVED', 'REJECTED') default 'PENDING' null,
                          submitted_at datetime null,
                          reviewed_at datetime null,
                          reviewed_by char(36) null,
                          note text null,
                          last_rejected_at datetime null,
                          rejected_count int default 0 not null,
                          constraint fk_tutor_application_tutor foreign key (tutor_id) references tutors (id)
);
CREATE TABLE
    news (
             id CHAR(36) NOT NULL,
             title VARCHAR(255) NOT NULL,
             slug VARCHAR(255) NOT NULL,
             summary TEXT NULL,
             content_html LONGTEXT NULL,
             thumbnail_url VARCHAR(500) NULL,
             status ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
             published_at DATETIME NULL,
             author_id CHAR(36) NULL,
             is_featured TINYINT (1) NOT NULL DEFAULT 0,
             created_date       datetime   default CURRENT_TIMESTAMP null,
             last_modified_date datetime   default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
             created_by         char(36)                             null,
             last_modified_by   char(36)                             null,
             is_deleted         tinyint(1) default 0                 null,
             CONSTRAINT pk_news PRIMARY KEY (id),
             CONSTRAINT uk_news_slug UNIQUE (slug),
             CONSTRAINT fk_news_author_admin FOREIGN KEY (author_id) REFERENCES admins (id),
             KEY idx_news_status_published (status, published_at),
             KEY idx_news_author (author_id)
);
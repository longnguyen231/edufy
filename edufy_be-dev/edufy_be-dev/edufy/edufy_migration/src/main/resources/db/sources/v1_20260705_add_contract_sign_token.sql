ALTER TABLE contract
    ADD COLUMN sign_token VARCHAR(128) NULL,
    ADD COLUMN sign_token_expires_at DATETIME NULL;

ALTER TABLE contract_signature
    ADD COLUMN role ENUM('ADMIN','TUTOR','COUNTERPARTY') NULL AFTER signer_id,
    ADD COLUMN status ENUM('pending','signed','declined') NOT NULL DEFAULT 'pending' AFTER role,
    ADD COLUMN signature_type ENUM('E_SIGN','UPLOAD') NOT NULL DEFAULT 'E_SIGN' AFTER status,
    ADD COLUMN signed_payload JSON NULL AFTER signed_at,
    ADD INDEX idx_contract_signature_status (contract_id, status),
    ADD INDEX idx_contract_signature_signer (signer_id, status);

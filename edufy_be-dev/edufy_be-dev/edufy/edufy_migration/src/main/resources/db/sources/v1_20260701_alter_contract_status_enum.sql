ALTER TABLE contract
    MODIFY COLUMN contract_status ENUM('draft','pending','active','rejected','signed','terminated','suspended') NOT NULL DEFAULT 'draft';

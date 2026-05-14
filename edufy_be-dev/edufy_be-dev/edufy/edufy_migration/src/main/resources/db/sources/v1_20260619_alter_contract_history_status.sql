ALTER TABLE contract_history
    MODIFY COLUMN status ENUM('draft','pending','active','rejected','signed','terminated','suspended') NULL;

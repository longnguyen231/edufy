create table
    contract_signature (
                           id char(36) not null primary key,
                           attachment_id char(36) null,
                           contract_id char(36) null,
                           signed_by varchar(100) null,
                           signer_id char(36) null,
                           signed_at datetime null,
                           last_modified_by varchar(36) null,
                           last_modified_date datetime null,
                           create_by varchar(36) null,
                           created_date datetime null,
                           is_deleted tinyint (1) default 0 null,
                           constraint contract_signature_ibfk_1 foreign key (attachment_id) references attachments (id),
                           constraint contract_signature_ibfk_2 foreign key (contract_id) references contract (id)
);
create table
    contract (
                 id char(36) not null primary key,
                 admin_id char(36) null,
                 tutor_id char(36) null,
                 contract_template_id char(36) null,
                 contract_type varchar(50) null,
                 start_date datetime null,
                 end_date datetime null,
                 contract_rate decimal(12, 2) null,
                 payment_term varchar(100) null,
                 payment_account varchar(255) null,
                 contract_status enum ('draft', 'signed', 'active', 'terminated') default 'draft' not null,
                 termination_reason text null,
                 term text null,
                 signed_pdf_url varchar(255) null,
                 last_modified_by varchar(36) null,
                 last_modified_date datetime null,
                 create_by varchar(36) null,
                 create_date datetime null,
                 is_deleted tinyint (1) default 0 not null,
                 constraint contract_ibfk_1 foreign key (admin_id) references admins(id),
                 constraint contract_ibfk_3 foreign key (contract_template_id) references contract_template (id)
);
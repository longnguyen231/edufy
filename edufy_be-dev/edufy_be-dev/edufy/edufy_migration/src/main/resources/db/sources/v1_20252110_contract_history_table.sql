create table
    contract_history (
                         id char(36) not null primary key,
                         contract_id char(36) null,
                         version_no int null,
                         action_type enum ('create', 'update', 'delete') not null,
                         status enum ('draft', 'signed', 'active', 'terminated') null,
                         contract_snapshot text null,
                         start_date datetime null,
                         end_date datetime null,
                         last_modified_date datetime null,
                         last_modified_by varchar(100) null,
                         is_delete tinyint (1) default 0 null,
                         created_by varchar(100) null,
                         create_date datetime null,
                         constraint contract_history_ibfk_1 foreign key (contract_id) references contract (id)
);
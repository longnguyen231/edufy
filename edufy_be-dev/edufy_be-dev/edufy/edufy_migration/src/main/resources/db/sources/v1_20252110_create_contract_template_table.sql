create table
    contract_template (
                          id char(36) not null primary key,
                          title varchar(255) not null,
                          content longtext null,
                          admin_id char(36) null,
                          created_by varchar(36) null,
                          create_date datetime null,
                          last_modified_date datetime null,
                          last_modified_by varchar(36) null,
                          is_delete tinyint (1) default 0 null,
                          constraint contract_template_ibfk_1 foreign key (admin_id) references admins(id)
);
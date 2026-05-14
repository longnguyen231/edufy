package com.vn.edufy.infrastructure.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "contract_history")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractHistorySql {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "contract_id", length = 36)
    private String contractId;

    @Column(name = "version_no")
    private Integer versionNo;

    @Column(name = "action_type", length = 20)
    private String actionType;

    @Column(name = "status", length = 20)
    private String status;

    @Column(name = "contract_snapshot", columnDefinition = "LONGTEXT")
    private String contractSnapshot;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(name = "last_modified_date")
    private LocalDateTime lastModifiedDate;

    @Column(name = "last_modified_by", length = 100)
    private String lastModifiedBy;

    @Column(name = "is_delete")
    private Boolean deleted;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "create_date")
    private LocalDateTime createdDate;
}

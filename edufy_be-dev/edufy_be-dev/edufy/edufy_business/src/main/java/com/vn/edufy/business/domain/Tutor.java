package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.domain.event.TutorProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;
import com.vn.edufy.common.enums.tutor.Status;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Tutor extends BaseModel {
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private Instant dateOfBirth;
    private String phoneNumber;
    private String address;
    private Integer gender;
    private String description;
    private String avatar;
    private String cvUrl;
    private Status status = Status.PENDING;
    private Instant bannedUntil;
    private boolean verified;
    private String accountId;
    private Integer subscriptionBoostWeight;
    private Double averageRating;
    private Long reviewCount;
    private Integer priceAvg;
    private Integer experienceYear;
    private String subscriptionTier;

    private final transient List<Object> domainEvents = new ArrayList<>();

    public void updateStatus(Status newStatus, AdminStatusChange statusChange) {
        this.status = newStatus;
        if (statusChange != null) {
            registerEvent(TutorStatusChangedEvent.builder()
                    .tutorId(this.getId())
                    .statusChange(statusChange)
                    .build());
        }
    }

    public void recordProfileUpdate(AdminProfileUpdate profileUpdate) {
        if (profileUpdate != null) {
            registerEvent(TutorProfileUpdatedEvent.builder()
                    .tutorId(this.getId())
                    .profileUpdate(profileUpdate)
                    .build());
        }
    }

    public List<Object> getDomainEvents() {
        return Collections.unmodifiableList(domainEvents);
    }

    public void clearDomainEvents() {
        domainEvents.clear();
    }

    private void registerEvent(Object event) {
        if (event != null) {
            domainEvents.add(event);
        }
    }
    private Long studentCount;
    private Long favouriteCount;
}

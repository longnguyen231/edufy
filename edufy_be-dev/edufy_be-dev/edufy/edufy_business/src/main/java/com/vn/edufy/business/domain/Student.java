package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.domain.event.StudentProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.StudentStatusChangedEvent;
import com.vn.edufy.business.dto.auth.RegisterDTO;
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
public class Student extends BaseModel {
    private String email;
    private String username;
    private String firstName;
    private String lastName;
    private String avatar;
    private String phone;
    private Instant dateOfBirth;
    private String accountId;
    private boolean verified;
    private final transient List<Object> domainEvents = new ArrayList<>();

    public void updateInfoRegister(RegisterDTO registerdto) {
        this.firstName = registerdto.getFirstName();
        this.lastName = registerdto.getLastName();
        this.phone = registerdto.getPhone();
        this.dateOfBirth = registerdto.getDateOfBirth();
    }

    public void updateVerified(boolean verified, AdminStatusChange statusChange) {
        this.verified = verified;
        applyStatusChange(statusChange);
    }

    public void applyStatusChange(AdminStatusChange statusChange) {
        if (statusChange != null) {
            registerEvent(StudentStatusChangedEvent.builder()
                    .studentId(this.getId())
                    .statusChange(statusChange)
                    .build());
        }
    }

    public void recordProfileUpdate(AdminProfileUpdate profileUpdate) {
        if (profileUpdate != null) {
            registerEvent(StudentProfileUpdatedEvent.builder()
                    .studentId(this.getId())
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
}

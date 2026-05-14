package com.vn.edufy.business.dto.tutor;

import com.vn.edufy.business.dto.subject.SubjectDTO;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
public class TutorDTO {
    private String id;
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
    private List<SubjectDTO> subjects;
    private Integer subscriptionBoostWeight;
    private double score;
    private Long studentCount;
    private Long favouriteCount;
    private boolean isSaved;
}

package com.vn.edufy.business.dto.subscription;

import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import lombok.*;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TutorSubscriptionQRCodeDTO {
    private TutorSubscription tutorSubscription;
    private QrCodeDTO  qrCodeDTO;
}

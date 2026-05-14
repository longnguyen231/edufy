package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.PayrollRequest;
import com.vn.edufy.business.domain.Refund;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;

public interface QrCodeRepository {
    QrCodeDTO generateDepositQrCode(Transaction transaction);
    QrCodeDTO generateDepositQrCode(Refund refund);
    QrCodeDTO generateDepositQrCode(PayrollRequest payrollRequest);
}

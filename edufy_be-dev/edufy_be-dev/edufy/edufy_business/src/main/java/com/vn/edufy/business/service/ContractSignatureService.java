package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.business.domain.Tutor;

public interface ContractSignatureService {

    ContractSignature recordTutorESign(Contract contract,
                                       Tutor tutor,
                                       Attachment attachment,
                                       String signedPayload,
                                       boolean updateContractStatus);

    ContractSignature recordAdminUpload(Contract contract,
                                        String adminId,
                                        String adminDisplayName,
                                        Attachment attachment,
                                        String signedPayload);
}

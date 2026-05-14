export interface SubscriptionPlan {
    id: string;
    code: string;
    name: string;
    description: string;
    durationMonths: number;
    weeklyMaxSessions: number;
    depositAmount: number;
    searchBoostWeight: number;
    refundEligibilityDays: number;
    refundAmountType: "PERCENT" | "FIXED";
    refundAmountValue: number;
}

export interface TutorSubscriptionSnapshot {
    id: string;
    createdDate: string;
    createdBy: string;
    lastModifiedDate: string;
    lastModifiedBy: string;
    isDeleted: boolean;
    tutorId: string;
    planId: string;
    purchaseTransactionId: string;
    status: string;
    startAt: string | null;
    endAt: string | null;
    refundDeadlineAt: string | null;
    durationMonthsSnapshot: number;
    weeklySessionCapSnapshot: number;
    boostWeightSnapshot: number;
    priceSnapshot: number;
    firstBookingAt: string | null;
    refundNote: string | null;
    current: boolean;
}

export interface TutorSubscriptionQrData {
    qrCode: string;
    qrDataURL: string;
}

export interface TutorSubscriptionQrResponse {
    tutorSubscription: TutorSubscriptionSnapshot;
    qrCodeDTO: {
        code: string;
        desc: string;
        data: TutorSubscriptionQrData;
    };
}

export interface TutorSubscriptionEligibility {
    eligible: boolean;
    reason: string | null;
    endAt: string | null;
}

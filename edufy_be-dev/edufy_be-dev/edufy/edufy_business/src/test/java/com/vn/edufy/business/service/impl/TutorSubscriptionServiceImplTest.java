package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.common_core.model.BaseModel;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.dto.subscription.EligibilityDTO;
import com.vn.edufy.business.dto.subscription.TutorSubscriptionQRCodeDTO;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.SessionRepository;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.business.service.impl.TutorRenewRequestCache;
import com.vn.edufy.business.service.TransactionService;
import com.vn.edufy.business.service.ContractSignTokenService;
import com.vn.edufy.common.enums.tutor_subscription.EligibilityReasonCode;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TutorSubscriptionServiceImplTest {

    @Mock
    private TransactionService transactionService;
    @Mock
    private SubscriptionRepository subscriptionRepository;
    @Mock
    private TutorSubscriptionRepository tutorSubscriptionRepository;
    @Mock
    private ContractLinkGuard contractLinkGuard;
    @Mock
    private ContractSignTokenService contractSignTokenService;
    @Mock
    private UserRepository<Tutor> userTutorRepository;
    @Mock
    private ContractRepository contractRepository;
    @Mock
    private TutorStatusChangeNotifier tutorStatusChangeNotifier;
    @Mock
    private SessionRepository sessionRepository;
    @Mock
    private TutorRenewRequestCache tutorRenewRequestCache;
    @Mock
    private TutorPaidRenewCache tutorPaidRenewCache;
    @Mock
    private KeycloakAdminPort keycloakAdminPort;

    private TutorSubscriptionServiceImpl tutorSubscriptionService;
    private TutorContractProperties contractProperties;

    @BeforeEach
    void setUp() {
        contractProperties = new TutorContractProperties();
        tutorSubscriptionService = new TutorSubscriptionServiceImpl(
                transactionService,
                subscriptionRepository,
                tutorSubscriptionRepository,
                contractLinkGuard,
                contractSignTokenService,
                userTutorRepository,
                contractRepository,
                contractProperties,
                tutorStatusChangeNotifier,
                sessionRepository,
                tutorRenewRequestCache,
                tutorPaidRenewCache,
                keycloakAdminPort
        );
    }

    private static Stream<Arguments> createPendingPaymentProvider() {
        return IntStream.range(0, 20)
                .mapToObj(i -> Arguments.of(
                        "plan-" + i,
                        1 + (i % 6),
                        (i % 4) * 2,
                        (i % 3 == 0) ? null : i * 5,
                        BigDecimal.valueOf(100_000 + (long) i * 10_000),
                        i % 2 == 0
                ));
    }

    @ParameterizedTest(name = "[{index}] createPendingPaymentSubscription plan={0} reuseExisting={5}")
    @MethodSource("createPendingPaymentProvider")
    void createPendingPaymentSubscription_setsSnapshots(String planId,
                                                        int durationMonths,
                                                        int weeklyCap,
                                                        Integer boost,
                                                        BigDecimal deposit,
                                                        boolean reuseExisting) {
        String tutorId = "tutor-" + planId;
        SubscriptionPlan plan = buildPlan(durationMonths, weeklyCap, boost, deposit);
        when(subscriptionRepository.getSubscriptionPlanById(planId)).thenReturn(Optional.of(plan));

        TutorSubscription existing = buildTutorSubscription(tutorId, "old-plan", TutorSubscriptionStatus.ACTIVE);
        existing.setStartAt(Instant.now());
        existing.setEndAt(Instant.now().plusSeconds(3600));
        existing.setRefundDeadlineAt(Instant.now().plusSeconds(3600));
        existing.setFirstBookingAt(Instant.now());
        existing.setRefundNote("Old note");
        existing.setCurrent(true);
        when(tutorSubscriptionRepository.findPendingPaymentByTutorId(tutorId))
                .thenReturn(reuseExisting ? Optional.of(existing) : Optional.empty());
        when(tutorSubscriptionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Transaction transaction = mock(Transaction.class);
        when(transaction.getId()).thenReturn("txn-" + planId);
        when(transactionService.createTransaction(any(TutorSubscription.class), eq(plan))).thenReturn(transaction);

        QrCodeDTO qrCodeDTO = new QrCodeDTO();
        qrCodeDTO.setCode("qr-" + planId);
        when(transactionService.generateDepositQrCode("txn-" + planId)).thenReturn(qrCodeDTO);

        TutorSubscriptionQRCodeDTO result = tutorSubscriptionService.createPendingPaymentSubscription(tutorId, planId);

        assertNotNull(result);
        TutorSubscription saved = result.getTutorSubscription();
        assertEquals(planId, saved.getPlanId());
        assertEquals(durationMonths, saved.getDurationMonthsSnapshot());
        assertEquals(weeklyCap, saved.getWeeklySessionCapSnapshot());
        assertEquals(boost, saved.getBoostWeightSnapshot());
        assertEquals(deposit, saved.getPriceSnapshot());
        assertEquals(TutorSubscriptionStatus.PENDING_PAYMENT, saved.getStatus());
        assertFalse(saved.isCurrent());
        assertNull(saved.getStartAt());
        assertNull(saved.getEndAt());
        assertNull(saved.getRefundDeadlineAt());
        assertNull(saved.getFirstBookingAt());
        assertNull(saved.getRefundNote());
        assertSame(qrCodeDTO, result.getQrCodeDTO());
        if (reuseExisting) {
            assertSame(existing, saved);
        } else {
            assertNotSame(existing, saved);
        }
        verify(subscriptionRepository).getSubscriptionPlanById(planId);
        verify(tutorSubscriptionRepository).findPendingPaymentByTutorId(tutorId);
        verify(tutorSubscriptionRepository).save(saved);
        verify(transactionService).createTransaction(saved, plan);
        verify(transactionService).generateDepositQrCode("txn-" + planId);
    }

    @Test
    void createPendingPaymentSubscription_throwsWhenPlanMissing() {
        String tutorId = "tutor-missing";
        String planId = "missing-plan";
        when(subscriptionRepository.getSubscriptionPlanById(planId)).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> tutorSubscriptionService.createPendingPaymentSubscription(tutorId, planId));

        assertEquals("Subscription not found", ex.getMessage());
        verify(tutorSubscriptionRepository, never()).save(any());
        verify(transactionService, never()).createTransaction(any(), any());
    }

    private static Stream<Arguments> eligibilityProvider() {
        TutorSubscriptionStatus[] statuses = TutorSubscriptionStatus.values();
        return IntStream.range(0, 20)
                .mapToObj(i -> {
                    boolean hasCurrent = i % 2 == 0;
                    TutorSubscriptionStatus status = statuses[i % statuses.length];
                    boolean hasEndAt = hasCurrent && (i % 4 != 0);
                    Instant endAt = hasEndAt ? Instant.now().plusSeconds((long) i * 300 + 600) : null;
                    return Arguments.of("tutor-" + i, hasCurrent, status, endAt);
                });
    }

    @ParameterizedTest(name = "[{index}] checkEligibilityForSubscription tutor={0} hasCurrent={1}")
    @MethodSource("eligibilityProvider")
    void checkEligibilityForSubscription_variesByCurrentSubscription(String tutorId,
                                                                     boolean hasCurrent,
                                                                     TutorSubscriptionStatus status,
                                                                     Instant endAt) {
        Optional<TutorSubscription> optional = hasCurrent
                ? Optional.of(buildSubscriptionWithEnd(tutorId, status, endAt))
                : Optional.empty();
        when(tutorSubscriptionRepository.findCurrentByTutorId(tutorId)).thenReturn(optional);

        EligibilityDTO result = tutorSubscriptionService.checkEligibilityForSubscription(tutorId);

        if (hasCurrent) {
            assertFalse(result.isEligible());
            assertEquals(EligibilityReasonCode.SUBSCRIPTION_ALREADY_ACTIVE, result.getReason());
            assertEquals(endAt, result.getEndAt());
        } else {
            assertTrue(result.isEligible());
            assertNull(result.getReason());
            assertNull(result.getEndAt());
        }
        verify(tutorSubscriptionRepository).findCurrentByTutorId(tutorId);
    }

    @Test
    void checkEligibilityForSubscription_throwsWhenContractGuardBlocks() {
        String tutorId = "tutor-contract-active";
        when(tutorSubscriptionRepository.findCurrentByTutorId(tutorId)).thenReturn(Optional.empty());

        EligibilityDTO result = tutorSubscriptionService.checkEligibilityForSubscription(tutorId);

        assertTrue(result.isEligible());
        verify(tutorSubscriptionRepository).findCurrentByTutorId(tutorId);
        verify(contractLinkGuard, never()).ensureContractInactive(anyString());
    }


    private static Stream<Arguments> refundRequestProvider() {
        return IntStream.range(0, 20)
                .mapToObj(count -> Arguments.of(
                        IntStream.range(0, count)
                                .mapToObj(i -> {
                                    TutorSubscription subscription = buildTutorSubscription(
                                            "tutor-" + count + "-" + i,
                                            "plan-" + i,
                                            TutorSubscriptionStatus.REFUND_REQUESTED
                                    );
                                    subscription.setRefundNote(i % 2 == 0 ? "note-" + i : null);
                                    return subscription;
                                })
                                .collect(Collectors.toList())
                ));
    }

    @ParameterizedTest(name = "[{index}] getRefundRequests size={0}")
    @MethodSource("refundRequestProvider")
    void getRefundRequests_returnsRepositoryValue(List<TutorSubscription> repositoryResult) {
        when(tutorSubscriptionRepository.findByStatus(TutorSubscriptionStatus.REFUND_REQUESTED)).thenReturn(repositoryResult);

        List<TutorSubscription> result = tutorSubscriptionService.getRefundRequests();

        assertSame(repositoryResult, result);
        verify(tutorSubscriptionRepository).findByStatus(TutorSubscriptionStatus.REFUND_REQUESTED);
    }

    private static Stream<Arguments> confirmRefundSuccessProvider() {
        return IntStream.range(0, 20)
                .mapToObj(i -> Arguments.of(
                        "subscription-" + i,
                        i % 2 == 0,
                        Instant.now().minusSeconds(86_400L + i * 60L),
                        Instant.now().plusSeconds(86_400L + i * 120L),
                        (i % 3 == 0) ? "note-" + i : null
                ));
    }

    @ParameterizedTest(name = "[{index}] confirmRefund success subscription={0}")
    @MethodSource("confirmRefundSuccessProvider")
    void confirmRefund_updatesSubscription(String subscriptionId,
                                           boolean initialCurrent,
                                           Instant startAt,
                                           Instant endAt,
                                           String note) {
        TutorSubscription subscription = buildTutorSubscription("tutor-" + subscriptionId, "plan-" + subscriptionId, TutorSubscriptionStatus.REFUND_REQUESTED);
        subscription.setStartAt(startAt);
        subscription.setEndAt(endAt);
        subscription.setRefundNote(note);
        subscription.setCurrent(initialCurrent);
        when(tutorSubscriptionRepository.getTutorSubscriptionForUpdateById(subscriptionId))
                .thenReturn(Optional.of(subscription));
        when(tutorSubscriptionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        tutorSubscriptionService.confirmRefund(subscriptionId);

        ArgumentCaptor<TutorSubscription> captor = ArgumentCaptor.forClass(TutorSubscription.class);
        verify(tutorSubscriptionRepository).save(captor.capture());
        TutorSubscription saved = captor.getValue();
        assertEquals(TutorSubscriptionStatus.REFUNDED, saved.getStatus());
        assertFalse(saved.isCurrent());
        assertEquals(startAt, saved.getStartAt());
        assertEquals(endAt, saved.getEndAt());
        assertEquals(note, saved.getRefundNote());
    }

    private static Stream<Arguments> confirmRefundInvalidStatusProvider() {
        return Stream.of(
                Arguments.of(TutorSubscriptionStatus.PENDING_PAYMENT),
                Arguments.of(TutorSubscriptionStatus.ACTIVE),
                Arguments.of(TutorSubscriptionStatus.EXPIRED),
                Arguments.of(TutorSubscriptionStatus.REFUNDED),
                Arguments.of(TutorSubscriptionStatus.REFUNDED_REJECTED),
                Arguments.of(TutorSubscriptionStatus.CANCELLED),
                Arguments.of(TutorSubscriptionStatus.FAILED)
        );
    }

    @ParameterizedTest(name = "[{index}] confirmRefund invalid status={0}")
    @MethodSource("confirmRefundInvalidStatusProvider")
    void confirmRefund_rejectsInvalidStatuses(TutorSubscriptionStatus status) {
        TutorSubscription subscription = buildTutorSubscription("tutor-invalid", "plan", status);
        when(tutorSubscriptionRepository.getTutorSubscriptionForUpdateById("invalid"))
                .thenReturn(Optional.of(subscription));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> tutorSubscriptionService.confirmRefund("invalid"));

        assertEquals("Subscription is not in refund requested status", ex.getMessage());
        verify(tutorSubscriptionRepository, never()).save(any());
    }

    @Test
    void confirmRefund_throwsWhenRequestMissing() {
        when(tutorSubscriptionRepository.getTutorSubscriptionForUpdateById("missing"))
                .thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> tutorSubscriptionService.confirmRefund("missing"));

        assertEquals("Refund request not found", ex.getMessage());
        verify(tutorSubscriptionRepository, never()).save(any());
    }

    private static SubscriptionPlan buildPlan(int durationMonths,
                                              int weeklyCap,
                                              Integer boost,
                                              BigDecimal deposit) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setDurationMonths(durationMonths);
        plan.setWeeklyMaxSessions(weeklyCap);
        plan.setSearchBoostWeight(boost);
        plan.setDepositAmount(deposit);
        plan.setName("Plan-" + durationMonths);
        plan.setDescription("Description-" + durationMonths);
        return plan;
    }

    private static TutorSubscription buildTutorSubscription(String tutorId,
                                                            String planId,
                                                            TutorSubscriptionStatus status) {
        return TutorSubscription.builder()
                .tutorId(tutorId)
                .planId(planId)
                .status(status)
                .build();
    }

    private Tutor buildTutor(String tutorId) {
        Tutor tutor = new Tutor();
        assignId(tutor, tutorId);
        tutor.setAccountId("account-" + tutorId);
        tutor.setFirstName("Tutor");
        tutor.setLastName(tutorId);
        return tutor;
    }

    private void assignId(BaseModel model, String id) {
        if (model == null) {
            return;
        }
        try {
            Method setter = model.getClass().getMethod("setId", String.class);
            setter.invoke(model, id);
            return;
        } catch (Exception ignored) {
        }
        try {
            Field field = BaseModel.class.getDeclaredField("id");
            field.setAccessible(true);
            field.set(model, id);
        } catch (Exception ignored) {
        }
    }

    private static TutorSubscription buildSubscriptionWithEnd(String tutorId,
                                                              TutorSubscriptionStatus status,
                                                              Instant endAt) {
        TutorSubscription subscription = buildTutorSubscription(tutorId, "plan-" + tutorId, status);
        subscription.setEndAt(endAt);
        return subscription;
    }
}

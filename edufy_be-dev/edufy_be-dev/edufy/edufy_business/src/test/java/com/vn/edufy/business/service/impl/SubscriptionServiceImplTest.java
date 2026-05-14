//package com.vn.edufy.business.service.impl;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.SubscriptionPlan;
//import com.vn.edufy.business.repository.SubscriptionRepository;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.junit.jupiter.params.ParameterizedTest;
//import org.junit.jupiter.params.provider.Arguments;
//import org.junit.jupiter.params.provider.MethodSource;
//import org.mockito.ArgumentCaptor;
//import org.mockito.Mock;
//import org.mockito.junit.jupiter.MockitoExtension;
//
//import java.math.BigDecimal;
//import java.util.List;
//import java.util.Optional;
//import java.util.stream.IntStream;
//import java.util.stream.Stream;
//
//import static org.junit.jupiter.api.Assertions.*;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.*;
//
//@ExtendWith(MockitoExtension.class)
//class SubscriptionServiceImplTest {
//
//    @Mock
//    private SubscriptionRepository subscriptionRepository;
//
//    private SubscriptionServiceImpl subscriptionService;
//
//    @BeforeEach
//    void setUp() {
//        subscriptionService = new SubscriptionServiceImpl(subscriptionRepository);
//    }
//
//    private static Stream<Arguments> createPlanProvider() {
//        return IntStream.range(0, 20)
//                .mapToObj(i -> Arguments.of(
//                        "PLAN-" + (char) ('A' + (i % 26)),
//                        "Plan name " + i,
//                        "Description for plan " + i,
//                        1 + (i % 12),
//                        2 + (i % 6),
//                        BigDecimal.valueOf(100_000 + (long) i * 50_000),
//                        i % 5,
//                        "REFUND_TYPE_" + (i % 3),
//                        BigDecimal.valueOf(10_000L * (i + 1))
//                ));
//    }
//
//    @ParameterizedTest(name = "[{index}] createSubscriptionPlan success code={0}")
//    @MethodSource("createPlanProvider")
//    void createSubscriptionPlan_savesWhenCodeUnique(String code,
//                                                    String name,
//                                                    String description,
//                                                    int durationMonths,
//                                                    int weeklyMaxSessions,
//                                                    BigDecimal deposit,
//                                                    int boost,
//                                                    String refundType,
//                                                    BigDecimal refundValue) {
//        SubscriptionPlan plan = buildPlan(code, name, description, durationMonths, weeklyMaxSessions, deposit, boost, refundType, refundValue);
//        when(subscriptionRepository.getSubscriptionPlanByCode(code)).thenReturn(Optional.empty());
//        when(subscriptionRepository.saveSubscriptionPlan(any(SubscriptionPlan.class)))
//                .thenAnswer(invocation -> invocation.getArgument(0));
//
//        SubscriptionPlan result = subscriptionService.createSubscriptionPlan(plan);
//
//        assertNotNull(result);
//        assertEquals(code, result.getCode());
//        assertEquals(name, result.getName());
//        assertEquals(description, result.getDescription());
//        assertEquals(durationMonths, result.getDurationMonths());
//        assertEquals(weeklyMaxSessions, result.getWeeklyMaxSessions());
//        assertEquals(deposit, result.getDepositAmount());
//        assertEquals(boost, result.getSearchBoostWeight());
//        assertEquals(refundType, result.getRefundAmountType());
//        assertEquals(refundValue, result.getRefundAmountValue());
//
//        ArgumentCaptor<SubscriptionPlan> captor = ArgumentCaptor.forClass(SubscriptionPlan.class);
//        verify(subscriptionRepository).getSubscriptionPlanByCode(code);
//        verify(subscriptionRepository).saveSubscriptionPlan(captor.capture());
//        SubscriptionPlan saved = captor.getValue();
//        assertEquals(plan, saved);
//    }
//
//    @Test
//    void createSubscriptionPlan_throwsWhenCodeExists() {
//        SubscriptionPlan plan = buildPlan("PLAN-DUP", "Plan dup", "desc", 3, 4, BigDecimal.TEN, 1, "REFUND", BigDecimal.ONE);
//        when(subscriptionRepository.getSubscriptionPlanByCode("PLAN-DUP"))
//                .thenReturn(Optional.of(plan));
//
//        BusinessException ex = assertThrows(BusinessException.class,
//                () -> subscriptionService.createSubscriptionPlan(plan));
//
//        assertEquals("Subscription code is already existed", ex.getMessage());
//        verify(subscriptionRepository, never()).saveSubscriptionPlan(any());
//    }
//
//    private static Stream<Arguments> getAllProvider() {
//        return IntStream.range(0, 20)
//                .mapToObj(count -> Arguments.of(
//                        IntStream.range(0, count)
//                                .mapToObj(i -> buildPlan(
//                                        "PLAN-" + count + "-" + i,
//                                        "Plan name " + count + "-" + i,
//                                        "Description " + i,
//                                        1 + (i % 6),
//                                        2 + (i % 4),
//                                        BigDecimal.valueOf(150_000L + i * 20_000L),
//                                        i % 3,
//                                        "TYPE" + (i % 2),
//                                        BigDecimal.valueOf((i + 1) * 5_000L)
//                                ))
//                                .toList()
//                ));
//    }
//
//    @ParameterizedTest(name = "[{index}] getAllSubscriptionPlan size={0}")
//    @MethodSource("getAllProvider")
//    void getAllSubscriptionPlan_returnsRepositoryResult(List<SubscriptionPlan> plans) {
//        when(subscriptionRepository.getAll()).thenReturn(plans);
//
//        List<SubscriptionPlan> result = subscriptionService.getAllSubscriptionPlan();
//
//        assertSame(plans, result);
//        verify(subscriptionRepository).getAll();
//    }
//
//    private static SubscriptionPlan buildPlan(String code,
//                                              String name,
//                                              String description,
//                                              int durationMonths,
//                                              int weeklyMaxSessions,
//                                              BigDecimal deposit,
//                                              int boostWeight,
//                                              String refundType,
//                                              BigDecimal refundValue) {
//        SubscriptionPlan plan = new SubscriptionPlan();
//        plan.setCode(code);
//        plan.setName(name);
//        plan.setDescription(description);
//        plan.setDurationMonths(durationMonths);
//        plan.setWeeklyMaxSessions(weeklyMaxSessions);
//        plan.setDepositAmount(deposit);
//        plan.setSearchBoostWeight(boostWeight);
//        plan.setRefundAmountType(refundType);
//        plan.setRefundAmountValue(refundValue);
//        return plan;
//    }
//}

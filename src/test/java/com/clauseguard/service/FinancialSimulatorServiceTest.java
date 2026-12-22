package com.clauseguard.service;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class FinancialSimulatorServiceTest {

    private final FinancialSimulatorService simulator = new FinancialSimulatorService();

    @Test
    void healthInsurance_appliesProportionateDeductionAndCoPay() {
        Map<String, Object> result = simulator.simulate("health_insurance", Map.of(
                "sumInsured", 1000000,
                "hospitalBill", 180000,
                "roomRentPerDay", 15000,
                "eligibleRoomRentPerDay", 10000,
                "hospitalDays", 5,
                "doctorCharges", 30000,
                "surgeonCharges", 50000,
                "medicinesAndConsumables", 45000,
                "coPayPercentage", 10,
                "hasProportionateDeduction", true
        ));

        long payout = ((Number) result.get("estimated_payout")).longValue();
        long outOfPocket = ((Number) result.get("out_of_pocket")).longValue();

        assertTrue(outOfPocket > 0);
        assertEquals(180000L, payout + outOfPocket);
        assertNotNull(result.get("itemized_breakdown"));
    }

    @Test
    void rentalTermination_forfeitsDepositDuringLockIn() {
        Map<String, Object> early = simulator.simulate("rental_termination", Map.of(
                "monthlyRent", 50000,
                "depositAmount", 150000,
                "monthsCompleted", 4,
                "lockInMonths", 12
        ));
        assertEquals(0.0, ((Number) early.get("estimated_payout")).doubleValue());
        assertEquals(150000.0, ((Number) early.get("out_of_pocket")).doubleValue());

        Map<String, Object> completed = simulator.simulate("rental_termination", Map.of(
                "monthlyRent", 50000,
                "depositAmount", 150000,
                "monthsCompleted", 12,
                "lockInMonths", 12
        ));
        assertEquals(150000.0, ((Number) completed.get("estimated_payout")).doubleValue());
        assertEquals(0.0, ((Number) completed.get("out_of_pocket")).doubleValue());
    }

    @Test
    void npsCalculator_computesCorpusAndMonthlyPension() {
        Map<String, Object> result = simulator.simulate("nps_calculator", Map.of(
                "monthlyContribution", 10000,
                "currentAge", 30,
                "retirementAge", 60,
                "expectedAnnualReturnPct", 10,
                "annuityAllocationPct", 40,
                "annuityRatePct", 6
        ));

        long corpus = ((Number) result.get("estimated_payout")).longValue();
        long pension = ((Number) result.get("out_of_pocket")).longValue();
        long invested = ((Number) result.get("total_invested")).longValue();

        assertEquals(3600000L, invested);
        assertTrue(corpus > invested);
        assertTrue(pension > 0);
    }
}

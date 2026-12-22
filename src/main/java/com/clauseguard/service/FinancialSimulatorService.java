package com.clauseguard.service;

import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class FinancialSimulatorService {

    private static final Locale INDIA = Locale.forLanguageTag("en-IN");

    public Map<String, Object> simulate(String scenarioType, Map<String, Object> params) {
        if ("health_insurance".equals(scenarioType)) {
            return simulateHealthInsurance(params);
        }
        if ("rental_termination".equals(scenarioType)) {
            return simulateRentalTermination(params);
        }
        if ("nps_calculator".equals(scenarioType)) {
            return simulateNps(params);
        }

        double amount = toDouble(params.get("amount"), 10000);
        return Map.of(
                "estimated_payout", 0,
                "out_of_pocket", 0,
                "itemized_breakdown", List.of(
                        Map.of("label", "Standard Simulation", "amount", amount, "notes", "Estimated standard outcome")
                ),
                "rules_applied", List.of("Standard terms applied"),
                "assumptions", List.of("Standard baseline"),
                "summary", "Simulation executed with default parameters."
        );
    }

    public Map<String, Object> simulateHealthInsurance(Map<String, Object> params) {
        double sumInsured = toDouble(params.get("sumInsured"), 1000000);
        double hospitalBill = toDouble(params.get("hospitalBill"), 180000);
        double roomRentPerDay = toDouble(params.get("roomRentPerDay"), 15000);
        double eligibleRoomRentPerDay = toDouble(params.get("eligibleRoomRentPerDay"), 10000);
        double hospitalDays = toDouble(params.get("hospitalDays"), 5);
        double doctorCharges = toDouble(params.get("doctorCharges"), 30000);
        double surgeonCharges = toDouble(params.get("surgeonCharges"), 50000);
        double medicinesAndConsumables = toDouble(params.get("medicinesAndConsumables"), 45000);
        double coPayPercentage = toDouble(params.get("coPayPercentage"), 10);
        boolean hasProportionateDeduction = toBoolean(params.get("hasProportionateDeduction"), true);

        double actualRoomTotal = roomRentPerDay * hospitalDays;
        double eligibleRoomTotal = eligibleRoomRentPerDay * hospitalDays;
        double roomRentExcess = Math.max(0, actualRoomTotal - eligibleRoomTotal);

        double proportionateDeduction = 0;
        double otherExpenses = doctorCharges + surgeonCharges + medicinesAndConsumables;

        if (hasProportionateDeduction && roomRentPerDay > eligibleRoomRentPerDay && eligibleRoomRentPerDay > 0 && actualRoomTotal > 0) {
            double ratio = eligibleRoomTotal / actualRoomTotal;
            double eligibleOther = otherExpenses * ratio;
            proportionateDeduction = otherExpenses - eligibleOther;
        }

        double subtotalBeforeCopay = Math.max(0, hospitalBill - roomRentExcess - proportionateDeduction);
        double coPayAmount = (subtotalBeforeCopay * coPayPercentage) / 100.0;
        double estimatedPayout = Math.min(sumInsured, Math.max(0, subtotalBeforeCopay - coPayAmount));
        double outOfPocket = Math.max(0, hospitalBill - estimatedPayout);

        List<Map<String, Object>> breakdown = List.of(
                Map.of("label", "Total Hospital Bill", "amount", hospitalBill, "notes", "Original itemized billing"),
                Map.of("label", "Room Rent Excess Deduction", "amount", roomRentExcess,
                        "notes", String.format("Actual (%.0f/day) vs Eligible (%.0f/day)", roomRentPerDay, eligibleRoomRentPerDay)),
                Map.of("label", "Proportionate Deductions", "amount", Math.round(proportionateDeduction),
                        "notes", hasProportionateDeduction ? "Applied to doctor & surgical fees" : "Not applicable in this policy"),
                Map.of("label", "Co-Pay Deduction", "amount", Math.round(coPayAmount),
                        "notes", String.format("%.0f%% co-pay applied on eligible claim", coPayPercentage)),
                Map.of("label", "Estimated Insurer Payout", "amount", Math.round(estimatedPayout), "notes", "Payable by insurance company"),
                Map.of("label", "Estimated Out-of-Pocket Expense", "amount", Math.round(outOfPocket), "notes", "Net patient liability")
        );

        List<String> rulesApplied = List.of(
                hasProportionateDeduction ? "Proportionate deduction active on room rent cap" : "No proportionate deduction clause triggered",
                coPayPercentage > 0 ? String.format("%.0f%% mandatory co-payment factored", coPayPercentage) : "Zero co-pay policy",
                "Sum insured cap of ₹" + formatInr(sumInsured) + " respected"
        );

        List<String> assumptions = List.of(
                String.format("Calculations based on %.0f hospital days", hospitalDays),
                String.format("Eligible room rent limit set at ₹%.0f/day", eligibleRoomRentPerDay)
        );

        String summary = String.format(
                "Out of total bill ₹%s, insurance covers approx ₹%s with an out-of-pocket patient liability of ₹%s.",
                formatInr(hospitalBill), formatInr(Math.round(estimatedPayout)), formatInr(Math.round(outOfPocket))
        );

        return Map.of(
                "estimated_payout", Math.round(estimatedPayout),
                "out_of_pocket", Math.round(outOfPocket),
                "itemized_breakdown", breakdown,
                "rules_applied", rulesApplied,
                "assumptions", assumptions,
                "summary", summary
        );
    }

    public Map<String, Object> simulateRentalTermination(Map<String, Object> params) {
        double monthlyRent = toDouble(params.get("monthlyRent"), 50000);
        double depositAmount = toDouble(params.get("depositAmount"), 150000);
        double monthsCompleted = toDouble(params.get("monthsCompleted"), 4);
        double lockInMonths = toDouble(params.get("lockInMonths"), 12);

        boolean isEarly = monthsCompleted < lockInMonths;
        double forfeitedDeposit = isEarly ? depositAmount : 0;
        double refundAmount = depositAmount - forfeitedDeposit;

        List<Map<String, Object>> breakdown = List.of(
                Map.of("label", "Total Security Deposit", "amount", depositAmount, "notes", "Paid at inception"),
                Map.of("label", "Early Termination Forfeiture", "amount", forfeitedDeposit,
                        "notes", isEarly
                                ? String.format("Terminated at month %.0f before %.0f month lock-in", monthsCompleted, lockInMonths)
                                : "Lock-in completed successfully"),
                Map.of("label", "Net Deposit Refundable", "amount", refundAmount, "notes", "Returned to tenant")
        );

        List<String> rulesApplied = List.of(
                isEarly ? "Lock-in period violation penalty enforced" : "Post lock-in standard notice refund"
        );
        List<String> assumptions = List.of(
                String.format("Lock-in period: %.0f months (Monthly rent: ₹%s)", lockInMonths, formatInr(monthlyRent))
        );
        String summary = isEarly
                ? String.format("Early exit at month %.0f results in total forfeiture of ₹%s deposit.", monthsCompleted, formatInr(forfeitedDeposit))
                : String.format("Successful completion allows full deposit refund of ₹%s.", formatInr(refundAmount));

        return Map.of(
                "estimated_payout", refundAmount,
                "out_of_pocket", forfeitedDeposit,
                "itemized_breakdown", breakdown,
                "rules_applied", rulesApplied,
                "assumptions", assumptions,
                "summary", summary
        );
    }

    public Map<String, Object> simulateNps(Map<String, Object> params) {
        double monthlyContribution = toDouble(params.get("monthlyContribution"), 5000);
        int currentAge = (int) Math.round(toDouble(params.get("currentAge"), 30));
        int retirementAge = (int) Math.round(toDouble(params.get("retirementAge"), 60));
        double expectedReturnPct = toDouble(params.get("expectedAnnualReturnPct"), 10);
        double annuityAllocationPct = Math.max(40, Math.min(100, toDouble(params.get("annuityAllocationPct"), 40)));
        double annuityRatePct = toDouble(params.get("annuityRatePct"), 6);

        int years = Math.max(1, retirementAge - currentAge);
        int months = years * 12;
        double monthlyRate = (expectedReturnPct / 100.0) / 12.0;

        double totalInvested = monthlyContribution * months;
        double totalCorpus = monthlyRate > 0
                ? monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate)
                : totalInvested;
        double wealthGained = Math.max(0, totalCorpus - totalInvested);

        double annuityCorpus = totalCorpus * (annuityAllocationPct / 100.0);
        double lumpSumWithdrawal = totalCorpus - annuityCorpus;
        double estimatedMonthlyPension = (annuityCorpus * (annuityRatePct / 100.0)) / 12.0;

        List<Map<String, Object>> breakdown = List.of(
                Map.of("label", "Total Principal Invested", "amount", Math.round(totalInvested),
                        "notes", String.format("₹%s/month for %d years (%d months)", formatInr(monthlyContribution), years, months)),
                Map.of("label", "Estimated Wealth Gained", "amount", Math.round(wealthGained),
                        "notes", String.format("Compounded at %.1f%% p.a.", expectedReturnPct)),
                Map.of("label", "Total Retirement Corpus", "amount", Math.round(totalCorpus),
                        "notes", String.format("Maturity value at age %d", retirementAge)),
                Map.of("label", "Tax-Free Lump Sum Withdrawal", "amount", Math.round(lumpSumWithdrawal),
                        "notes", String.format("%.0f%% of total corpus", 100.0 - annuityAllocationPct)),
                Map.of("label", "Annuity Corpus Reinvested", "amount", Math.round(annuityCorpus),
                        "notes", String.format("%.0f%% allocated to annuity (min 40%% PFRDA rule)", annuityAllocationPct)),
                Map.of("label", "Estimated Monthly Pension", "amount", Math.round(estimatedMonthlyPension),
                        "notes", String.format("At %.1f%% annual annuity rate", annuityRatePct))
        );

        List<String> rulesApplied = List.of(
                String.format("PFRDA minimum 40%% annuity allocation respected (%.0f%% selected)", annuityAllocationPct),
                String.format("Investment horizon: %d years (Age %d to %d)", years, currentAge, retirementAge),
                "Lump sum withdrawal up to 60% is tax-exempt under current NPS rules"
        );

        List<String> assumptions = List.of(
                String.format("Expected annual return: %.1f%%", expectedReturnPct),
                String.format("Annuity return rate: %.1f%%", annuityRatePct)
        );

        String summary = String.format(
                "Investing ₹%s/month for %d years builds a corpus of ₹%s (wealth gain ₹%s), giving ₹%s tax-free lump sum and ~₹%s/month pension.",
                formatInr(monthlyContribution), years, formatInr(totalCorpus), formatInr(wealthGained),
                formatInr(lumpSumWithdrawal), formatInr(estimatedMonthlyPension)
        );

        return Map.of(
                "estimated_payout", Math.round(totalCorpus),
                "out_of_pocket", Math.round(estimatedMonthlyPension),
                "lump_sum_withdrawal", Math.round(lumpSumWithdrawal),
                "total_invested", Math.round(totalInvested),
                "itemized_breakdown", breakdown,
                "rules_applied", rulesApplied,
                "assumptions", assumptions,
                "summary", summary
        );
    }

    private double toDouble(Object val, double defaultVal) {
        if (val instanceof Number n) return n.doubleValue();
        if (val instanceof String s) {
            try { return Double.parseDouble(s); } catch (NumberFormatException ignored) {}
        }
        return defaultVal;
    }

    private boolean toBoolean(Object val, boolean defaultVal) {
        if (val instanceof Boolean b) return b;
        if (val instanceof String s) return Boolean.parseBoolean(s);
        return defaultVal;
    }

    private String formatInr(double value) {
        return NumberFormat.getNumberInstance(INDIA).format(Math.round(value));
    }
}

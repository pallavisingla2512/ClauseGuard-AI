import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calculator,
  DollarSign,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building,
  HeartPulse
} from 'lucide-react';

const SURGERY_PRESETS: Record<string, {
  label: string;
  hospitalBill: number;
  hospitalDays: number;
  roomRentPerDay: number;
  doctorCharges: number;
  surgeonCharges: number;
  medicinesAndConsumables: number;
}> = {
  'General Surgery': {
    label: 'General / Custom Surgery',
    hospitalBill: 180000,
    hospitalDays: 5,
    roomRentPerDay: 15000,
    doctorCharges: 30000,
    surgeonCharges: 50000,
    medicinesAndConsumables: 45000,
  },
  'Cataract Surgery': {
    label: 'Cataract Surgery (Daycare)',
    hospitalBill: 55000,
    hospitalDays: 1,
    roomRentPerDay: 8000,
    doctorCharges: 8000,
    surgeonCharges: 25000,
    medicinesAndConsumables: 14000,
  },
  'Appendectomy': {
    label: 'Appendectomy (Laparoscopic)',
    hospitalBill: 110000,
    hospitalDays: 3,
    roomRentPerDay: 10000,
    doctorCharges: 18000,
    surgeonCharges: 38000,
    medicinesAndConsumables: 24000,
  },
  'Gallbladder (Laparoscopic)': {
    label: 'Gallbladder Removal (Cholecystectomy)',
    hospitalBill: 135000,
    hospitalDays: 3,
    roomRentPerDay: 12000,
    doctorCharges: 20000,
    surgeonCharges: 45000,
    medicinesAndConsumables: 34000,
  },
  'Maternity / C-Section': {
    label: 'Maternity / C-Section Delivery',
    hospitalBill: 160000,
    hospitalDays: 4,
    roomRentPerDay: 12000,
    doctorCharges: 28000,
    surgeonCharges: 48000,
    medicinesAndConsumables: 36000,
  },
  'Knee Replacement': {
    label: 'Knee Replacement (Orthopedic)',
    hospitalBill: 350000,
    hospitalDays: 6,
    roomRentPerDay: 15000,
    doctorCharges: 45000,
    surgeonCharges: 120000,
    medicinesAndConsumables: 95000,
  },
  'Cardiac Bypass (CABG)': {
    label: 'Cardiac Bypass Surgery (CABG)',
    hospitalBill: 550000,
    hospitalDays: 8,
    roomRentPerDay: 18000,
    doctorCharges: 75000,
    surgeonCharges: 180000,
    medicinesAndConsumables: 151000,
  },
};

export default function FinancialSimulatorPage() {
  const [searchParams] = useSearchParams();
  const docId = searchParams.get('docId') || 'doc-health-01';

  const [scenarioType, setScenarioType] = useState<'health_insurance' | 'rental_termination'>('health_insurance');
  const [surgeryType, setSurgeryType] = useState('General Surgery');
  const [sumInsured, setSumInsured] = useState(1000000);
  const [hospitalBill, setHospitalBill] = useState(180000);
  const [roomRentPerDay, setRoomRentPerDay] = useState(15000);
  const [eligibleRoomRentPerDay, setEligibleRoomRentPerDay] = useState(10000);
  const [hospitalDays, setHospitalDays] = useState(5);
  const [doctorCharges, setDoctorCharges] = useState(30000);
  const [surgeonCharges, setSurgeonCharges] = useState(50000);
  const [medicinesAndConsumables, setMedicinesAndConsumables] = useState(45000);
  const [coPayPercentage, setCoPayPercentage] = useState(10);
  const [hasProportionateDeduction, setHasProportionateDeduction] = useState(true);

  // Rental params
  const [monthlyRent, setMonthlyRent] = useState(50000);
  const [depositAmount, setDepositAmount] = useState(150000);
  const [monthsCompleted, setMonthsCompleted] = useState(4);
  const [lockInMonths, setLockInMonths] = useState(12);

  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleSurgeryChange = (selected: string) => {
    setSurgeryType(selected);
    const preset = SURGERY_PRESETS[selected];
    if (preset) {
      setHospitalBill(preset.hospitalBill);
      setHospitalDays(preset.hospitalDays);
      setRoomRentPerDay(preset.roomRentPerDay);
      setDoctorCharges(preset.doctorCharges);
      setSurgeonCharges(preset.surgeonCharges);
      setMedicinesAndConsumables(preset.medicinesAndConsumables);
    }
  };

  const runSimulation = async () => {
    setLoading(true);
    const inputParams = scenarioType === 'health_insurance' ? {
      surgeryType,
      sumInsured,
      hospitalBill,
      roomRentPerDay,
      eligibleRoomRentPerDay,
      hospitalDays,
      doctorCharges,
      surgeonCharges,
      medicinesAndConsumables,
      coPayPercentage,
      hasProportionateDeduction
    } : {
      monthlyRent,
      depositAmount,
      monthsCompleted,
      lockInMonths
    };

    try {
      const res = await fetch('/api/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: docId,
          scenario_type: scenarioType,
          input_params: inputParams
        })
      });
      const data = await res.json();
      setResult(data.output_results);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [scenarioType]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Deterministic Calculation Engine
          </span>
          <h1 className="text-2xl font-bold mt-1">What-If Financial Simulator</h1>
          <p className="text-sm text-slate-300 mt-1">
            Calculate accurate out-of-pocket costs, insurer payouts, room rent caps, proportionate deductions, and deposit forfeitures.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <button
              onClick={() => setScenarioType('health_insurance')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                scenarioType === 'health_insurance'
                  ? 'bg-[#087F70] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <HeartPulse className="w-4 h-4" /> Health Insurance Claim
            </button>
            <button
              onClick={() => setScenarioType('rental_termination')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                scenarioType === 'rental_termination'
                  ? 'bg-[#087F70] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Building className="w-4 h-4" /> Rental Early Exit
            </button>
          </div>

          {scenarioType === 'health_insurance' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Type of Surgery / Procedure</label>
                <select
                  value={surgeryType}
                  onChange={(e) => handleSurgeryChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
                >
                  {Object.entries(SURGERY_PRESETS).map(([key, preset]) => (
                    <option key={key} value={key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Sum Insured (₹)</label>
                  <input
                    type="number"
                    value={sumInsured}
                    onChange={(e) => setSumInsured(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Total Hospital Bill (₹)</label>
                  <input
                    type="number"
                    value={hospitalBill}
                    onChange={(e) => setHospitalBill(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Actual Room Rent / Day (₹)</label>
                  <input
                    type="number"
                    value={roomRentPerDay}
                    onChange={(e) => setRoomRentPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Policy Room Limit / Day (₹)</label>
                  <input
                    type="number"
                    value={eligibleRoomRentPerDay}
                    onChange={(e) => setEligibleRoomRentPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Hospital Days</label>
                  <input
                    type="number"
                    value={hospitalDays}
                    onChange={(e) => setHospitalDays(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Co-Pay (%)</label>
                  <input
                    type="number"
                    value={coPayPercentage}
                    onChange={(e) => setCoPayPercentage(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="prop-ded"
                  checked={hasProportionateDeduction}
                  onChange={(e) => setHasProportionateDeduction(e.target.checked)}
                  className="rounded text-[#087F70] focus:ring-[#087F70]"
                />
                <label htmlFor="prop-ded" className="text-xs font-medium text-slate-700">
                  Apply Proportionate Deductions on Associated Expenses
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Monthly Rent (₹)</label>
                  <input
                    type="number"
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Security Deposit (₹)</label>
                  <input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Months Completed</label>
                  <input
                    type="number"
                    value={monthsCompleted}
                    onChange={(e) => setMonthsCompleted(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Lock-in Period (Months)</label>
                  <input
                    type="number"
                    value={lockInMonths}
                    onChange={(e) => setLockInMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            onClick={runSimulation}
            disabled={loading}
            className="w-full py-3 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm"
          >
            <Calculator className="w-4 h-4" /> Recalculate Scenario
          </button>
        </div>

        {/* Results Breakdown */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Deterministic Calculation Results</h2>

          {result ? (
            <div className="space-y-6">
              <div className={`grid gap-4 ${scenarioType === 'health_insurance' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xs font-bold text-[#087F70] uppercase">
                    Estimated Payout / Refund
                  </p>
                  <p className="text-2xl font-extrabold text-[#087F70] mt-1">
                    ₹{(result.estimated_payout || 0).toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="p-4 rounded-xl border bg-red-50 border-red-200">
                  <p className="text-xs font-bold uppercase text-[#DC6157]">
                    Out-of-Pocket / Loss
                  </p>
                  <p className="text-2xl font-extrabold mt-1 text-[#DC6157]">
                    ₹{(result.out_of_pocket || 0).toLocaleString('en-IN')}
                  </p>
                </div>

                {scenarioType === 'health_insurance' && (
                  <div className="p-4 rounded-xl border bg-blue-50 border-blue-200">
                    <p className="text-xs font-bold uppercase text-blue-700">
                      % Covered
                    </p>
                    <p className="text-2xl font-extrabold mt-1 text-blue-700">
                      {result.coverage_percentage ?? (hospitalBill > 0 ? Math.round(((result.estimated_payout || 0) / hospitalBill) * 1000) / 10 : 0)}%
                    </p>
                  </div>
                )}
              </div>

              {scenarioType === 'health_insurance' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Coverage Ratio ({result.surgery_type || surgeryType})</span>
                    <span>
                      {result.coverage_percentage ?? (hospitalBill > 0 ? Math.round(((result.estimated_payout || 0) / hospitalBill) * 1000) / 10 : 0)}% covered by insurer
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-red-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#087F70] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, result.coverage_percentage ?? (hospitalBill > 0 ? ((result.estimated_payout || 0) / hospitalBill) * 100 : 0)))}%`
                      }}
                    />
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Itemized Breakdown</p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {result.itemized_breakdown?.map((item: any, idx: number) => (
                    <div key={idx} className="p-3 bg-slate-50/50 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{item.label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.notes}</p>
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        ₹{item.amount?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900 space-y-1">
                <p className="font-bold">AI Interpretation Summary:</p>
                <p>{result.summary}</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">Run simulation to view itemized breakdown.</div>
          )}
        </div>
      </div>
    </div>
  );
}

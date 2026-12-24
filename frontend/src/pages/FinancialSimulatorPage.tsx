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
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDocId = searchParams.get('docId') || '';

  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId);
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

  const parseMoney = (raw: string): number | null => {
    if (!raw) return null;
    const lakhMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:l|lakh|lakhs)\b/i);
    if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
    const croreMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)\b/i);
    if (croreMatch) return Math.round(parseFloat(croreMatch[1]) * 10000000);
    const numMatch = raw.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    return numMatch ? Math.round(parseFloat(numMatch[0])) : null;
  };

  const applyDocumentPolicy = async (doc: any) => {
    if (!doc) return;
    let clausesText = '';
    try {
      const clsRes = await fetch(`/api/documents/${doc.id}/clauses`);
      if (clsRes.ok) {
        const cls = await clsRes.json();
        if (Array.isArray(cls)) {
          clausesText = cls.map((c: any) => `${c.section_title || ''} ${c.clause_text || ''} ${c.plain_explanation || ''}`).join(' ');
        }
      }
    } catch {}

    let metrics: Record<string, any> = {};
    if (doc.key_metrics && typeof doc.key_metrics === 'object') {
      metrics = doc.key_metrics;
    } else if (typeof doc.key_metrics === 'string') {
      try { metrics = JSON.parse(doc.key_metrics); } catch {}
    }

    const findMetric = (patterns: string[]): string => {
      for (const [k, v] of Object.entries(metrics)) {
        const lk = k.toLowerCase();
        if (patterns.some(p => lk.includes(p))) return String(v ?? '');
      }
      return '';
    };

    const fullText = `${doc.title || ''} ${doc.summary || ''} ${doc.content_text || ''} ${clausesText}`.toLowerCase();
    const isRental = (doc.document_type || '').toLowerCase().includes('rent') || doc.domain_category === 'REAL_ESTATE';

    if (isRental) {
      const rentStr = findMetric(['monthly rent', 'rent']) || (fullText.match(/monthly rent[^0-9₹]*₹?\s*([\d,]+(?:\.\d+)?(?:\s*(?:l|lakh|lakhs))?)/i)?.[1] || '');
      const depStr = findMetric(['security deposit', 'deposit']) || (fullText.match(/security deposit[^0-9₹]*₹?\s*([\d,]+(?:\.\d+)?(?:\s*(?:l|lakh|lakhs))?)/i)?.[1] || '');
      const lockStr = findMetric(['lock-in', 'lock in']) || (fullText.match(/(\d+)\s*[- ]?month[s]?\s*lock[- ]?in/i)?.[1] || '');

      const nextRent = parseMoney(rentStr) || 50000;
      const nextDeposit = parseMoney(depStr) || 150000;
      const parsedLock = parseMoney(lockStr);
      const nextLock = parsedLock && parsedLock > 0 && parsedLock <= 60 ? parsedLock : 12;

      setScenarioType('rental_termination');
      setMonthlyRent(nextRent);
      setDepositAmount(nextDeposit);
      setLockInMonths(nextLock);

      await executeSimulation(doc.id, 'rental_termination', {
        monthlyRent: nextRent,
        depositAmount: nextDeposit,
        monthsCompleted,
        lockInMonths: nextLock
      });
      return;
    }

    const sumStr = findMetric(['sum insured', 'coverage', 'sum_insured']) ||
      (fullText.match(/sum insured[^0-9₹]*₹?\s*([\d,]+(?:\.\d+)?(?:\s*(?:l|lakh|lakhs|cr|crore))?)/i)?.[1] || '') ||
      (doc.title || '');
    const parsedSum = parseMoney(sumStr);
    const nextSum = parsedSum && parsedSum >= 50000 ? parsedSum : 1000000;

    const roomStr = findMetric(['room rent', 'room limit', 'room']) || '';
    const lowerRoom = roomStr.toLowerCase();
    let nextEligibleRoom = 10000;
    let nextProp = false;

    const noCapInDoc = lowerRoom.includes('actual') || lowerRoom.includes('no cap') || lowerRoom.includes('no limit') ||
      lowerRoom.includes('single private') || lowerRoom.includes('unlimited') ||
      fullText.includes('no room rent') || fullText.includes('covered at actuals') || fullText.includes('zero proportionate');

    if (noCapInDoc) {
      nextEligibleRoom = Math.max(25000, roomRentPerDay);
      nextProp = false;
    } else {
      const capNum = parseMoney(roomStr);
      if (capNum && capNum >= 1000) {
        nextEligibleRoom = capNum;
      } else if (roomStr.includes('%') || fullText.includes('1% of sum insured')) {
        nextEligibleRoom = Math.round(nextSum * 0.01);
      } else {
        const roomRegex = fullText.match(/room rent[^0-9₹]{0,30}₹?\s*([\d,]+)\s*(?:per day|\/day)/i);
        nextEligibleRoom = roomRegex ? (parseMoney(roomRegex[1]) || 10000) : Math.round(nextSum * 0.01);
      }
      const propStr = findMetric(['proportionate']);
      if (propStr.toLowerCase().includes('no') || fullText.includes('no proportionate')) {
        nextProp = false;
      } else if (propStr.toLowerCase().includes('yes') || fullText.includes('proportionate deduction')) {
        nextProp = true;
      }
    }

    const copayStr = findMetric(['co-pay', 'copay']) || '';
    let nextCopay = 0;
    const copayMatch = copayStr.match(/(\d+(?:\.\d+)?)\s*%/) || fullText.match(/(\d+(?:\.\d+)?)\s*%\s*co-?pay/i);
    if (copayStr.toLowerCase().includes('no') || copayStr.toLowerCase().includes('nil') || fullText.includes('zero co-pay') || fullText.includes('no co-pay')) {
      nextCopay = 0;
    } else if (copayMatch) {
      nextCopay = Number(copayMatch[1]);
    }

    setScenarioType('health_insurance');
    setSumInsured(nextSum);
    setEligibleRoomRentPerDay(nextEligibleRoom);
    setHasProportionateDeduction(nextProp);
    setCoPayPercentage(nextCopay);

    await executeSimulation(doc.id, 'health_insurance', {
      surgeryType,
      sumInsured: nextSum,
      hospitalBill,
      roomRentPerDay,
      eligibleRoomRentPerDay: nextEligibleRoom,
      hospitalDays,
      doctorCharges,
      surgeonCharges,
      medicinesAndConsumables,
      coPayPercentage: nextCopay,
      hasProportionateDeduction: nextProp
    });
  };

  const executeSimulation = async (
    docIdForSim: string,
    scenario: 'health_insurance' | 'rental_termination',
    inputParams: Record<string, any>
  ) => {
    setLoading(true);
    try {
      const res = await fetch('/api/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: docIdForSim || 'doc-health-01',
          scenario_type: scenario,
          input_params: inputParams
        })
      });
      const data = await res.json();
      setResult(data.output_results);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setDocuments(data);
          if (initialDocId) {
            const target = data.find((d: any) => d.id === initialDocId);
            if (target) {
              setSelectedDocId(target.id);
              void applyDocumentPolicy(target);
            }
          }
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleDocumentChange = (newDocId: string) => {
    setSelectedDocId(newDocId);
    if (!newDocId) {
      setSearchParams({});
      setResult(null);
      return;
    }
    setSearchParams({ docId: newDocId });
    const doc = documents.find((d: any) => d.id === newDocId);
    if (doc) void applyDocumentPolicy(doc);
  };

  const runSimulation = async () => {
    if (!selectedDocId) return;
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
    await executeSimulation(selectedDocId, scenarioType, inputParams);
  };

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
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Uploaded Policy / Agreement
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => handleDocumentChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
            >
              <option value="">-- Select an uploaded policy or rental agreement --</option>
              {documents.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({(d.document_type || 'document').replace(/_/g, ' ')})
                </option>
              ))}
            </select>
          </div>

          {!selectedDocId ? (
            <div className="py-12 px-4 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 space-y-2">
              <Calculator className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No Policy or Agreement Selected</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Choose an audited Health Insurance policy or Rental Agreement from the dropdown above to load its extracted terms and run the financial simulator.
              </p>
            </div>
          ) : (
            <>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <button
              onClick={() => {
                setScenarioType('health_insurance');
                void executeSimulation(selectedDocId, 'health_insurance', {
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
                });
              }}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                scenarioType === 'health_insurance'
                  ? 'bg-[#087F70] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <HeartPulse className="w-4 h-4" /> Health Insurance Claim
            </button>
            <button
              onClick={() => {
                setScenarioType('rental_termination');
                void executeSimulation(selectedDocId, 'rental_termination', {
                  monthlyRent,
                  depositAmount,
                  monthsCompleted,
                  lockInMonths
                });
              }}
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
          </>
          )}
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
            <div className="text-center py-16 text-slate-400 text-sm">
              {selectedDocId
                ? 'Click Recalculate Scenario to view itemized breakdown.'
                : 'Select a policy or rental agreement from the dropdown to see calculated payouts and out-of-pocket costs.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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

export default function FinancialSimulatorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDocId = searchParams.get('docId') || '';

  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId);
  const [scenarioType, setScenarioType] = useState<'health_insurance' | 'rental_termination'>('health_insurance');
  const [surgeryType, setSurgeryType] = useState('');
  const [sumInsured, setSumInsured] = useState(0);
  const [hospitalBill, setHospitalBill] = useState(0);
  const [roomRentPerDay, setRoomRentPerDay] = useState(0);
  const [eligibleRoomRentPerDay, setEligibleRoomRentPerDay] = useState(0);
  const [procedureLimitAmount, setProcedureLimitAmount] = useState<number | ''>('');
  const [hospitalDays, setHospitalDays] = useState(0);
  const [doctorCharges, setDoctorCharges] = useState(0);
  const [surgeonCharges, setSurgeonCharges] = useState(0);
  const [medicinesAndConsumables, setMedicinesAndConsumables] = useState(0);
  const [coPayPercentage, setCoPayPercentage] = useState(0);
  const [hasProportionateDeduction, setHasProportionateDeduction] = useState(true);

  // Rental params
  const [monthlyRent, setMonthlyRent] = useState(50000);
  const [depositAmount, setDepositAmount] = useState(150000);
  const [monthsCompleted, setMonthsCompleted] = useState(4);
  const [lockInMonths, setLockInMonths] = useState(12);

  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [documentMessage, setDocumentMessage] = useState('');
  const [calculatorValues, setCalculatorValues] = useState<any>(null);
  const [invalidExtraction, setInvalidExtraction] = useState(false);

  const handleSurgeryChange = (selected: string) => {
    setSurgeryType(selected);
    const limit = procedureLimits.find((item: any) => String(item.procedure || item.name || '').toLowerCase() === selected.toLowerCase());
    setProcedureLimitAmount(limit?.limit_amount ?? '');
    setResult(null);
  };

  const selectedDocument = documents.find((document: any) => document.id === selectedDocId);
  const procedureMetric = calculatorValues?.procedures;
  const procedureLimits: any[] = Array.isArray(calculatorValues?.procedure_limits) ? calculatorValues.procedure_limits : [];
  const documentProcedures: string[] = Array.isArray(procedureMetric)
    ? procedureMetric.map((procedure: any) => typeof procedure === 'string' ? procedure : String(procedure.procedure || procedure.name || '')).filter(Boolean)
    : typeof procedureMetric === 'string'
      ? procedureMetric.split(/[,;\n]/).map((item: string) => item.trim()).filter(Boolean)
      : [];
  const roomRentConditions: string[] = Array.isArray(calculatorValues?.room_rent_conditions)
    ? calculatorValues.room_rent_conditions.map(String)
    : calculatorValues?.room_rent_conditions ? [String(calculatorValues.room_rent_conditions)] : [];
  const copayCondition = calculatorValues?.copay_conditions ? String(calculatorValues.copay_conditions) : '';
  const selectedProcedureLimit = procedureLimits.find((item: any) =>
    String(item.procedure || item.name || '').toLowerCase() === surgeryType.toLowerCase()
  );

  const parseMoney = (raw: string): number | null => {
    if (!raw) return null;
    const lakhMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:l|lakh|lakhs)\b/i);
    if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
    const croreMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)\b/i);
    if (croreMatch) return Math.round(parseFloat(croreMatch[1]) * 10000000);
    const numMatch = raw.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    return numMatch ? Math.round(parseFloat(numMatch[0])) : null;
  };

  const clearHealthCalculator = () => {
    setSurgeryType(''); setSumInsured(0); setHospitalBill(0); setRoomRentPerDay(0);
    setEligibleRoomRentPerDay(0); setHospitalDays(0); setDoctorCharges(0);
    setSurgeonCharges(0); setMedicinesAndConsumables(0); setCoPayPercentage(0);
    setHasProportionateDeduction(false); setMonthlyRent(0); setDepositAmount(0);
    setMonthsCompleted(0); setLockInMonths(0); setResult(null);
    setDocumentMessage('This appears to be a pre-purchase document. You can use the general calculator provided below.');
  };

  const applyDocumentPolicy = async (doc: any) => {
    if (!doc) return;
    setInvalidExtraction(false);
    let savedCalculator: any = null;
    try {
      const profileResponse = await fetch(`/api/documents/${doc.id}/calculator-profile`);
      if (profileResponse.ok) savedCalculator = await profileResponse.json();
    } catch {}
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

    let metrics: Record<string, any> = savedCalculator?.calculator_values || {};
    setCalculatorValues(metrics);
    const documentLooksRental =
      (doc.document_type || '').toLowerCase().includes('rent') ||
      (doc.domain_category || '').toUpperCase() === 'REAL_ESTATE' ||
      /rental|lease|tenant|landlord/.test(`${doc.title || ''} ${doc.summary || ''}`.toLowerCase());
    setScenarioType(documentLooksRental ? 'rental_termination' : 'health_insurance');
    const extractionNotes = Array.isArray(metrics.extraction_notes)
      ? metrics.extraction_notes.map((note: any) => String(note).toLowerCase()).join(' ')
      : '';
    const isWrongDocumentType = extractionNotes.includes('rental agreement') &&
      extractionNotes.includes('not a health insurance policy');
    if (isWrongDocumentType) {
      clearHealthCalculator();
      setInvalidExtraction(true);
      setDocumentMessage('');
      setScenarioType(documentLooksRental ? 'rental_termination' : 'health_insurance');
      return;
    }
    if (savedCalculator?.issued_policy && metrics.is_issued_policy === false) {
      clearHealthCalculator();
      setScenarioType('health_insurance');
      return;
    }
    if (!savedCalculator && doc.key_metrics && typeof doc.key_metrics === 'object') {
      metrics = doc.key_metrics;
    } else if (!savedCalculator && typeof doc.key_metrics === 'string') {
      try { metrics = JSON.parse(doc.key_metrics); } catch {}
    }

    const findMetric = (patterns: string[]): string => {
      for (const [k, v] of Object.entries(metrics)) {
        const lk = k.toLowerCase().replace(/_/g, ' ');
        if (patterns.some(p => lk.includes(p))) return String(v ?? '');
      }
      return '';
    };

    const fullText = `${doc.title || ''} ${doc.summary || ''} ${doc.content_text || ''} ${clausesText}`.toLowerCase();
    const isRental = documentLooksRental;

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

    const policyNumber = String(metrics.policy_number || '') || findMetric(['policy number', 'policy no', 'certificate number', 'certificate no'])
      || (fullText.match(/(?:policy|certificate)\s*(?:number|no\.?|#)\s*[:\-]?\s*([a-z0-9][a-z0-9\-/]{4,})/i)?.[1] || '');
    const issuedPolicy = savedCalculator?.issued_policy === true || metrics.is_issued_policy === true;
    if (!issuedPolicy && (!policyNumber || /not (provided|available|applicable)|sample|example|illustrative/i.test(policyNumber))) {
      clearHealthCalculator();
      setScenarioType('health_insurance');
      return;
    }
    setDocumentMessage('Issued policy detected. Please verify calculator values which were loaded from the saved audit data.');

    const sumStr = metrics.sum_insured != null ? String(metrics.sum_insured) : findMetric(['sum insured', 'coverage']) ||
      (fullText.match(/sum insured[^0-9₹]*₹?\s*([\d,]+(?:\.\d+)?(?:\s*(?:l|lakh|lakhs|cr|crore))?)/i)?.[1] || '') ||
      (doc.title || '');
    const parsedSum = parseMoney(sumStr);
    const nextSum = parsedSum && parsedSum >= 50000 ? parsedSum : 0;

    const roomStr = metrics.room_rent_limit_per_day != null ? String(metrics.room_rent_limit_per_day) : findMetric(['room rent', 'room limit', 'room']) || '';
    const lowerRoom = roomStr.toLowerCase();
    let nextEligibleRoom = 0;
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
        nextEligibleRoom = roomRegex ? (parseMoney(roomRegex[1]) || 0) : (nextSum > 0 ? Math.round(nextSum * 0.01) : 0);
      }
      const propStr = metrics.proportionate_deduction == null ? findMetric(['proportionate']) : String(metrics.proportionate_deduction);
      if (metrics.proportionate_deduction === false || propStr.toLowerCase().includes('no') || fullText.includes('no proportionate')) {
        nextProp = false;
      } else if (propStr.toLowerCase().includes('yes') || fullText.includes('proportionate deduction')) {
        nextProp = true;
      }
    }

    const copayStr = metrics.copay_percentage != null ? `${metrics.copay_percentage}%` : findMetric(['co-pay', 'copay']) || '';
    let nextCopay = 0;
    const copayMatch = copayStr.match(/(\d+(?:\.\d+)?)\s*%/) || fullText.match(/(\d+(?:\.\d+)?)\s*%\s*co-?pay/i);
    if (copayStr.toLowerCase().includes('no') || copayStr.toLowerCase().includes('nil') || fullText.includes('zero co-pay') || fullText.includes('no co-pay')) {
      nextCopay = 0;
    } else if (copayMatch) {
      nextCopay = Number(copayMatch[1]);
    }

    const savedProcedures = findMetric(['procedures', 'procedure', 'surgery']);
    const firstProcedure = savedProcedures.split(/[,;\n]/).map(item => item.trim()).filter(Boolean)[0] || '';

    setScenarioType('health_insurance');
    setSurgeryType(firstProcedure);
    const firstLimit = procedureLimits.find((item: any) => String(item.procedure || item.name || '').toLowerCase() === firstProcedure.toLowerCase());
    setProcedureLimitAmount(firstLimit?.limit_amount ?? '');
    setSumInsured(nextSum);
    setEligibleRoomRentPerDay(nextEligibleRoom);
    setHasProportionateDeduction(nextProp);
    setCoPayPercentage(nextCopay);

    await executeSimulation(doc.id, 'health_insurance', {
      surgeryType: firstProcedure,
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
    if (invalidExtraction && scenario === 'health_insurance') {
      setResult(null);
      return;
    }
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
            {!invalidExtraction && documentMessage && <p className="mt-2 text-xs text-slate-500">{documentMessage}</p>}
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
                if (invalidExtraction) { setResult(null); return; }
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
                if (invalidExtraction) { setResult(null); return; }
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
              {calculatorValues?.is_issued_policy && <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Type of Surgery / Procedure</label>
                <select
                  value={surgeryType}
                  onChange={(e) => handleSurgeryChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
                >
                  {documentProcedures.map((procedure) => <option key={procedure} value={procedure}>{procedure}</option>)}
                </select>
                {false && selectedProcedureLimit && (
                  <div className="mt-2 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 uppercase">Procedure Limit Amount (₹)</label>
                    <input
                      type="number"
                      readOnly
                      value={selectedProcedureLimit.limit_amount ?? ''}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm"
                    />
                    <p className="text-[10px] text-slate-500">
                      {selectedProcedureLimit.limit || 'Limit amount extracted from the selected procedure.'}
                      {selectedProcedureLimit.condition ? ` — ${selectedProcedureLimit.condition}` : ''}
                    </p>
                  </div>
                )}
              </div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Sum Insured (₹)</label>
                  <input
                    type="number"
                    value={sumInsured || ''}
                    onChange={(e) => setSumInsured(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Applicable Procedure Limit (₹)</label>
                  <input
                    type="number"
                    value={procedureLimitAmount}
                    onChange={(e) => setProcedureLimitAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  {selectedProcedureLimit && (selectedProcedureLimit.limit || selectedProcedureLimit.condition) && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      {selectedProcedureLimit.limit || ''}
                      {selectedProcedureLimit.condition ? ` — ${selectedProcedureLimit.condition}` : ''}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Total Hospital Bill</label>
                <input
                  type="number"
                  value={hospitalBill || ''}
                  onChange={(e) => setHospitalBill(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Actual Room Rent / Day (₹)</label>
                  <input
                    type="number"
                    value={roomRentPerDay || ''}
                    onChange={(e) => setRoomRentPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Policy Room Limit / Day (₹)</label>
                  <input
                    type="number"
                    value={eligibleRoomRentPerDay || ''}
                    onChange={(e) => setEligibleRoomRentPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  {roomRentConditions.length > 0 && (
                    <div className="mt-1 text-[10px] text-slate-500 space-y-0.5">
                      {roomRentConditions.map((condition, index) => <p key={index}>{condition}</p>)}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Hospital Days</label>
                  <input
                    type="number"
                    value={hospitalDays || ''}
                    onChange={(e) => setHospitalDays(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Co-Pay (%)</label>
                  <input
                    type="number"
                    value={coPayPercentage || ''}
                    onChange={(e) => setCoPayPercentage(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  {copayCondition && <p className="mt-1 text-[10px] text-slate-500">{copayCondition}</p>}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Doctor Charges</label>
                  <input type="number" value={doctorCharges || ''} onChange={(e) => setDoctorCharges(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Surgeon Charges</label>
                  <input type="number" value={surgeonCharges || ''} onChange={(e) => setSurgeonCharges(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Medicines & Consumables</label>
                  <input type="number" value={medicinesAndConsumables || ''} onChange={(e) => setMedicinesAndConsumables(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="prop-ded"
                  checked={hasProportionateDeduction}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setHasProportionateDeduction(enabled);
                    if (selectedDocId && !invalidExtraction) {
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
                        hasProportionateDeduction: enabled
                      });
                    }
                  }}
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
                    value={monthlyRent || ''}
                    onChange={(e) => setMonthlyRent(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Security Deposit (₹)</label>
                  <input
                    type="number"
                    value={depositAmount || ''}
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
                    value={monthsCompleted || ''}
                    onChange={(e) => setMonthsCompleted(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Lock-in Period (Months)</label>
                  <input
                    type="number"
                    value={lockInMonths || ''}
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

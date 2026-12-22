export type DocumentType =
  | 'health_insurance'
  | 'term_life_insurance'
  | 'motor_insurance'
  | 'travel_insurance'
  | 'employment_offer'
  | 'employment_agreement'
  | 'rental_agreement'
  | 'loan_agreement'
  | 'credit_card_terms'
  | 'freelance_contract'
  | 'saas_subscription'
  | 'privacy_policy'
  | 'property_purchase'
  | 'unknown';

export type RiskSeverity = 'high' | 'medium' | 'low' | 'safe';

export type RiskCategory =
  | 'financial_traps'
  | 'hidden_charges'
  | 'lock_in_clauses'
  | 'cancellation_penalties'
  | 'auto_renewal'
  | 'hidden_exclusions'
  | 'unilateral_amendment'
  | 'liability_limitations'
  | 'restrictive_obligations'
  | 'data_privacy'
  | 'dispute_resolution'
  | 'ambiguous_wording'
  | 'missing_protections';

export interface DocumentRecord {
  id: string;
  title: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  document_type: DocumentType;
  status: 'uploaded' | 'processing' | 'audited' | 'error' | 'signed';
  fairness_score: number;
  risk_summary: {
    high: number;
    medium: number;
    low: number;
    safe: number;
  };
  estimated_exposure: number;
  parties: string[];
  effective_date?: string;
  currency: string;
  jurisdiction: string;
  created_at: string;
  updated_at: string;
  is_demo: boolean;
  content_text?: string;
}

export interface ClauseRecord {
  id: string;
  document_id: string;
  page_number: number;
  section_title: string;
  clause_text: string;
  plain_explanation: string;
  category: RiskCategory;
  severity: RiskSeverity;
  confidence: number;
  financial_implication?: string;
  user_obligation?: string;
  recommended_action?: string;
  source_citation: string;
  negotiable: boolean;
}

export interface DeadlineRecord {
  id: string;
  document_id: string;
  document_title: string;
  title: string;
  deadline_type: string;
  due_date: string;
  reminder_days: number[];
  status: 'active' | 'completed' | 'snoozed';
  source_clause: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'deadline';
  read: boolean;
  created_at: string;
  link_to?: string;
}

export interface SimulationScenario {
  id: string;
  document_id: string;
  scenario_type: string;
  input_params: Record<string, any>;
  output_results: {
    estimated_payout?: number;
    out_of_pocket?: number;
    itemized_breakdown: { label: string; amount: number; notes: string }[];
    rules_applied: string[];
    assumptions: string[];
    summary: string;
  };
  created_at: string;
}

export interface ComparisonMatrix {
  id: string;
  title: string;
  document_ids: string[];
  attributes: {
    name: string;
    values: Record<string, string | number>;
    best_value?: string;
    notes?: string;
  }[];
  recommendation: string;
}

export interface NegotiationRecord {
  id: string;
  clause_id: string;
  document_id: string;
  original_text: string;
  risk_explanation: string;
  proposed_replacement: string;
  alternative_compromise: string;
  talking_points: string[];
  email_template: string;
  whatsapp_template: string;
  status: 'draft' | 'shared' | 'under_discussion' | 'accepted' | 'rejected' | 'revised';
  tone: 'professional' | 'polite' | 'assertive' | 'concise';
}

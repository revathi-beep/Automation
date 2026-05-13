export type LeadStage =
  | 'new'
  | 'pending_review'
  | 'draft_rejected'
  | 'email_sent'
  | 'replied'
  | 'sdr_assigned'
  | 'completed'
  | 'archived';

export interface Lead {
  id: number;
  name: string;
  company_name: string;
  email: string;
  phone: string;
  problem_statement: string;
  stage: LeadStage;
  // AI persona
  persona_data: string | null;
  job_title: string | null;
  industry: string | null;
  // SDR
  assigned_sdr: string | null;
  sdr_notes: string | null;
  // WhatsApp
  wa_enrolled: number;
  wa_response: string | null;
  // Priority
  priority: 'high' | 'medium' | 'low';
  // Timestamps
  created_at: string;
  replied_at: string | null;
  archived_at: string | null;
  archived_reason: string | null;
}

export interface EmailAttachment {
  name: string;
  url: string;
  type: 'image' | 'pdf';
  size: number;
}

export interface CTAButton {
  id: string;
  label: string;
  url: string;
}

export interface EmailDraft {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_email: string;
  lead_company: string;
  lead_problem: string;
  subject: string;
  body: string;
  status: string;
  revision_notes: string | null;
  revision_count: number;
  attachments: string; // JSON: EmailAttachment[]
  cta_buttons: string; // JSON: CTAButton[]
  created_at: string;
  sent_at: string | null;
}

export interface Conversation {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_company: string;
  lead_email: string;
  channel: string;
  subject: string | null;
  message: string;
  direction: string;
  created_at: string;
}

export interface WhatsAppFlow {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_company: string;
  phone: string;
  status: string;
  response: string | null;
  enrolled_at: string;
  responded_at: string | null;
}

export interface PersonaData {
  industry: string;
  jobTitle: string;
  painPoints: string[];
  companySize: string;
  decisionMakerLevel: string;
  personaSummary: string;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  pendingReview: number;
  draftRejected: number;
  emailSent: number;
  replied: number;
  sdrAssigned: number;
  archived: number;
  waEnrolled: number;
  totalConversations: number;
}

export interface PipelineLead {
  id: number;
  name: string;
  company_name: string;
  stage: LeadStage;
  created_at: string;
  wa_enrolled: number;
  wa_response: string | null;
  industry: string | null;
  job_title: string | null;
}

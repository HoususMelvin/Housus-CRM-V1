import type { Role } from "@/lib/types";

export type AppointmentType = "viewing" | "call" | "meeting" | "task";

export type Appointment = {
  id: string;
  title: string;
  type: AppointmentType;
  scheduledAt: string;
  completed?: boolean;
  dealId?: string | null;
  dealLabel?: string | null;
};

export type DashboardTab =
  | "overview"
  | "pipeline"
  | "clients"
  | "calendar"
  | "calculator"
  | "requests"
  | "notifications"
  | "profile";

export const PIPELINE_STAGES = [
  "New Lead",
  "Contacted",
  "In Discussion",
  "Viewing",
  "Proposal",
  "Closed",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export type FollowUpUrgency = "overdue" | "due_soon" | "on_track";

export type DealPendingDoc = {
  id: string;
  name: string;
  status: string;
};

export type DealRecord = {
  id: string;
  shortRef: string;
  requestId: string | null;
  property: string;
  enclave: string;
  price: number;
  commissionRate: number;
  buyer: string;
  buyerOrigin: string;
  clientPhone: string | null;
  clientEmail: string | null;
  transactionType: string;
  stage: PipelineStage;
  fee: number;
  probability: number;
  specs: string;
  legalStatus: string;
  financing: string;
  preferences: string;
  notes: string[];
  isArchived: boolean;
  isManual: boolean;
  lastContactedAt: string;
  daysSinceContact: number;
  followUpUrgency: FollowUpUrgency;
  temperature: "hot" | "warm" | "cold" | null;
  leadQuality: string | null;
  pendingDocsCount: number;
  verifiedDocsCount: number;
  totalDocsCount: number;
  pendingDocNames: string[];
  pendingDocs: DealPendingDoc[];
};

export type ListingSpotlight = {
  id: string;
  slug: string;
  title: string;
  enclave: string;
  price: string;
  specs: string;
  subtitle: string;
};

export type AgendaItem = {
  id: string;
  time: string;
  title: string;
  meta: string;
  type: AppointmentType;
  completed: boolean;
  dealId?: string | null;
  dealLabel?: string | null;
};

export type FollowUpTask = {
  id: string;
  title: string;
  tag: string;
  urgency: FollowUpUrgency;
  daysSinceContact: number;
  stage: string;
  recommendedAction: string;
  completed: boolean;
};

export type CalculatorUnitOption = {
  type: string;
  label: string;
  bedrooms: number;
  bathrooms: number;
  builtUp: number;
  priceFrom: number;
  priceTo: number;
};

export type CalculatorProperty = {
  id: string;
  slug: string;
  title: string;
  area: string;
  basePrice: number;
  baseSize: number;
  tenure: string;
  units: CalculatorUnitOption[];
};

export type IncomingRequest = {
  id: string;
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  message: string | null;
  slaDeadline: string | null;
  source: string;
  property: string;
  budget: string;
  receivedAt: string;
  status: "Assigned" | "Accepted";
  acceptedDealId: string | null;
};

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  dealId?: string | null;
  targetTab?: DashboardTab | null;
};

export type AgentProfileSummary = {
  id: string;
  name: string;
  initials: string;
  role: string;
  rawRole: Role;
  title: string;
  license: string;
  email: string;
  phone: string;
  focusAreas: string[];
  renNumber: string | null;
  photoUrl: string | null;
  specialties: string[];
  blurb: string | null;
  quote: string | null;
  needsOnboarding: boolean;
};

export type EnclaveActivityRow = {
  enclave: string;
  active: number;
  volume: number;
};

export type DashboardInitialData = {
  profile: AgentProfileSummary;
  deals: DealRecord[];
  spotlights: ListingSpotlight[];
  calculatorProperties: CalculatorProperty[];
  agenda: AgendaItem[];
  followUps: FollowUpTask[];
  requests: IncomingRequest[];
  notifications: NotificationItem[];
  appointments: Appointment[];
  enclaveActivity: EnclaveActivityRow[];
};

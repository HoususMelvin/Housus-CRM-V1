export type AppointmentType = "viewing" | "call" | "meeting" | "task";

export type Appointment = {
  id: string;
  title: string;
  type: AppointmentType;
  scheduledAt: string;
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
  "New Request",
  "Applied",
  "Client Selected",
  "In Progress",
  "Docs Pending",
  "Closed",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export type DealRecord = {
  id: string;
  property: string;
  enclave: string;
  price: number;
  buyer: string;
  buyerOrigin: string;
  stage: PipelineStage;
  fee: number;
  probability: number;
  specs: string;
  legalStatus: string;
  financing: string;
  preferences: string;
  notes: string[];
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
};

export type FollowUpUrgency = "overdue" | "due_soon" | "on_track";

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
  source: string;
  property: string;
  budget: string;
  receivedAt: string;
  status: "Assigned" | "Accepted";
};

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
};

export type AgentProfileSummary = {
  id: string;
  name: string;
  initials: string;
  role: string;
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

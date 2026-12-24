"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import logoBlownUp from "@/assets/logo-blown-up-transparent.png";
import housusMonogram from "@/assets/housus-monogram.png";
import {
  Bell,
  Calculator,
  CalendarDays,
  Check,
  ExternalLink,
  FileCheck2,
  GitBranch,
  Home,
  Inbox,
  LayoutGrid,
  List,
  Mail,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Search,
  Shield,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import {
  PIPELINE_STAGES,
  type DashboardInitialData,
  type DashboardTab,
  type DealRecord,
  type PipelineStage,
} from "@/data/dashboard";
import { canAdvance } from "@/lib/pipeline";
import { csvToRecords } from "@/lib/csv";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "@/lib/contact-links";
import { CalendarView } from "@/components/dashboard/RedesignedCalendarView";
import { DossierDrawer } from "@/components/dashboard/DossierDrawer";
import { AdvisorOnboardingForm } from "@/components/dashboard/AdvisorOnboardingForm";
import { LoanCalculator } from "@/components/dashboard/LoanCalculator";
import { NewLeadModal, type CreateDealModalInput } from "@/components/dashboard/NewLeadModal";
import { PendingDocsModal } from "@/components/dashboard/PendingDocsModal";
import { createClient } from "@/lib/supabase/client";
import { acceptRequest, declineRequest } from "@/lib/actions/requests";
import {
  addManualClient,
  addManualClientsBulk,
  addNote,
  advanceStage,
  setTransactionArchived,
} from "@/lib/actions/transactions";
import { toggleAppointmentDone } from "@/lib/actions/appointments";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/notifications";

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString("en-MY")}`;
}

const TAB_PATHS: Record<DashboardTab, string> = {
  overview: "/dashboard",
  pipeline: "/dashboard/pipeline",
  clients: "/dashboard/clients",
  calendar: "/dashboard/calendar",
  calculator: "/dashboard/calculator",
  requests: "/dashboard/requests",
  notifications: "/dashboard/notifications",
  profile: "/dashboard/profile",
};

function pathToTab(pathname: string): DashboardTab {
  if (pathname.startsWith("/dashboard/pipeline")) return "pipeline";
  if (pathname.startsWith("/dashboard/clients")) return "clients";
  if (pathname.startsWith("/dashboard/calendar")) return "calendar";
  if (pathname.startsWith("/dashboard/calculator")) return "calculator";
  if (pathname.startsWith("/dashboard/requests")) return "requests";
  if (pathname.startsWith("/dashboard/notifications")) return "notifications";
  if (pathname.startsWith("/dashboard/profile")) return "profile";
  return "overview";
}

const STAGE_BADGE: Record<PipelineStage, string> = {
  Proposal: "bg-oxblood text-[#E8DED2]",
  Viewing: "bg-mahogany/15 text-mahogany border border-mahogany/30",
  "In Discussion": "bg-taupe/30 text-onyx",
  Contacted: "bg-bone text-onyx/80 hairline-border",
  "New Lead": "bg-bone text-onyx/75 hairline-border",
  Closed: "bg-emerald-900/10 text-emerald-900",
};

type ClientFocusFilter = "all" | "follow-ups" | "pending-docs" | "archived";

function getTabTitle(tab: DashboardTab, firstName: string): string {
  switch (tab) {
    case "overview":
      return `Good Day, ${firstName}`;
    case "pipeline":
      return "Deal Pipeline";
    case "clients":
      return "Client Directory";
    case "calendar":
      return "Viewings & Calendar";
    case "calculator":
      return "Pricing & Loan Calculator";
    case "requests":
      return "Incoming Requests";
    case "notifications":
      return "Notifications";
    case "profile":
      return "Advisor Profile";
  }
}

function formatSlaBadge(iso: string | null): { label: string; urgent: boolean } | null {
  if (!iso) return null;
  const deadline = new Date(iso);
  if (Number.isNaN(deadline.getTime())) return null;
  const minsLeft = Math.round((deadline.getTime() - Date.now()) / 60_000);
  if (minsLeft < 0) {
    return { label: "SLA Expired", urgent: true };
  }
  if (minsLeft < 60) {
    return { label: `${minsLeft}m left in SLA`, urgent: minsLeft <= 20 };
  }
  const timeStr = deadline.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return { label: `Respond by ${timeStr}`, urgent: false };
}

function StageFilterPills({
  stages,
  active,
  totalCount,
  layoutId,
  onSelect,
}: {
  stages: readonly ("All" | PipelineStage)[];
  active: "All" | PipelineStage;
  totalCount?: number;
  layoutId: string;
  onSelect: (stage: "All" | PipelineStage) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-wrap gap-1.5">
      {stages.map((st) => {
        const isActive = active === st;
        const label = st === "All" && totalCount !== undefined ? `All (${totalCount})` : st;
        return (
          <button
            key={st}
            type="button"
            onClick={() => onSelect(st)}
            className={`relative cursor-pointer rounded-full bg-bone px-3.5 py-1.5 micro-label text-[9px] hairline-border transition-colors duration-300 ${
              isActive ? "text-[#E8DED2]" : "text-onyx/75 hover:text-oxblood"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: reduce ? 0 : 0.35, ease: [0.4, 0, 0.2, 1] }}
                className="absolute -inset-px rounded-full bg-mahogany"
                aria-hidden
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function DashboardWorkspace({
  initialTab = "overview",
  initialData,
}: {
  initialTab?: DashboardTab;
  initialData: DashboardInitialData;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const agentProfile = initialData.profile;
  const firstName = agentProfile.name.split(" ")[0] || "Advisor";

  const TAB_TITLES: Record<DashboardTab, string> = {
    overview: getTabTitle("overview", firstName),
    pipeline: getTabTitle("pipeline", firstName),
    clients: getTabTitle("clients", firstName),
    calendar: getTabTitle("calendar", firstName),
    calculator: getTabTitle("calculator", firstName),
    requests: getTabTitle("requests", firstName),
    notifications: getTabTitle("notifications", firstName),
    profile: getTabTitle("profile", firstName),
  };

  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [deals, setDeals] = useState<DealRecord[]>(initialData.deals);
  const [stageFilter, setStageFilter] = useState<"All" | PipelineStage>("All");
  const [enclaveFilter, setEnclaveFilter] = useState<string | null>(null);
  const [pipelineView, setPipelineView] = useState<"board" | "table">("board");
  const [showArchivedPipeline, setShowArchivedPipeline] = useState(false);
  const [clientFilter, setClientFilter] = useState<ClientFocusFilter>("all");
  const [draggingDealId, setDraggingDealId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingDocsOpen, setPendingDocsOpen] = useState(false);
  const [agenda, setAgenda] = useState(initialData.agenda);
  const [followUps, setFollowUps] = useState(initialData.followUps);
  const [requests, setRequests] = useState(initialData.requests);
  const [notifications, setNotifications] = useState(initialData.notifications);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [appointments, setAppointments] = useState(initialData.appointments);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDeals(initialData.deals);
    setAgenda(initialData.agenda);
    setFollowUps(initialData.followUps);
    setRequests(initialData.requests);
    setNotifications(initialData.notifications);
    setAppointments(initialData.appointments);
  }, [initialData]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Sync URL query params (?filter=pending-docs|follow-ups|archived & ?deal=<id>) + browser Back/Forward
  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyLocation = () => {
      setActiveTab(pathToTab(window.location.pathname));
      const sp = new URLSearchParams(window.location.search);
      const f = sp.get("filter");
      if (f === "pending-docs" || f === "follow-ups" || f === "archived" || f === "all") {
        setClientFilter(f);
      }
      const dealParam = sp.get("deal");
      if (dealParam) setSelectedDealId(dealParam);
    };
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, []);

  const navigateToTab = useCallback(
    (tab: DashboardTab, opts?: { clientFilter?: ClientFocusFilter; enclave?: string | null }) => {
      setActiveTab(tab);
      setMobileOpen(false);
      if (opts?.clientFilter) setClientFilter(opts.clientFilter);
      if (opts?.enclave !== undefined) setEnclaveFilter(opts.enclave);

      if (typeof window !== "undefined") {
        const base = TAB_PATHS[tab];
        const params = new URLSearchParams();
        if (tab === "clients" && opts?.clientFilter && opts.clientFilter !== "all") {
          params.set("filter", opts.clientFilter);
        }
        const nextUrl = params.toString() ? `${base}?${params.toString()}` : base;
        if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
          window.history.pushState(null, "", nextUrl);
        }
      }
    },
    [],
  );

  // Global keyboard shortcut (Cmd/Ctrl+K) to focus search omnibox
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === "Escape") {
        setSearchFocused(false);
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3800);
  }

  const activeNonArchivedDeals = useMemo(() => deals.filter((d) => !d.isArchived), [deals]);
  const archivedDeals = useMemo(() => deals.filter((d) => d.isArchived), [deals]);

  const dealsWithPendingDocs = useMemo(
    () => activeNonArchivedDeals.filter((d) => d.pendingDocsCount > 0),
    [activeNonArchivedDeals],
  );

  const totalPendingDocsCount = useMemo(
    () => dealsWithPendingDocs.reduce((sum, d) => sum + d.pendingDocsCount, 0),
    [dealsWithPendingDocs],
  );

  const dealsWithDueFollowUps = useMemo(
    () =>
      activeNonArchivedDeals
        .filter((d) => d.stage !== "Closed" && d.followUpUrgency !== "on_track")
        .sort((a, b) => b.daysSinceContact - a.daysSinceContact),
    [activeNonArchivedDeals],
  );

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pool = showArchivedPipeline ? archivedDeals : activeNonArchivedDeals;
    return pool.filter((deal) => {
      const matchesStage = stageFilter === "All" || deal.stage === stageFilter;
      const matchesEnclave = !enclaveFilter || deal.enclave.toLowerCase() === enclaveFilter.toLowerCase();
      const matchesQuery =
        !q ||
        deal.property.toLowerCase().includes(q) ||
        deal.buyer.toLowerCase().includes(q) ||
        deal.enclave.toLowerCase().includes(q) ||
        deal.stage.toLowerCase().includes(q) ||
        (deal.clientPhone ?? "").toLowerCase().includes(q);
      return matchesStage && matchesEnclave && matchesQuery;
    });
  }, [activeNonArchivedDeals, archivedDeals, showArchivedPipeline, stageFilter, enclaveFilter, searchQuery]);

  const filteredClientCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base: DealRecord[] = activeNonArchivedDeals;
    if (clientFilter === "archived") base = archivedDeals;
    else if (clientFilter === "pending-docs") base = dealsWithPendingDocs;
    else if (clientFilter === "follow-ups") base = dealsWithDueFollowUps;

    return base.filter(
      (d) =>
        !q ||
        d.buyer.toLowerCase().includes(q) ||
        d.property.toLowerCase().includes(q) ||
        d.enclave.toLowerCase().includes(q) ||
        (d.clientPhone ?? "").toLowerCase().includes(q) ||
        (d.clientEmail ?? "").toLowerCase().includes(q),
    );
  }, [
    activeNonArchivedDeals,
    archivedDeals,
    dealsWithPendingDocs,
    dealsWithDueFollowUps,
    clientFilter,
    searchQuery,
  ]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter(
      (r) =>
        r.clientName.toLowerCase().includes(q) ||
        r.property.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        (r.clientPhone ?? "").toLowerCase().includes(q),
    );
  }, [requests, searchQuery]);

  // Global Omnibox Search Results (works from ANY tab!)
  const omniboxResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedDeals = deals
      .filter(
        (d) =>
          d.buyer.toLowerCase().includes(q) ||
          d.property.toLowerCase().includes(q) ||
          d.enclave.toLowerCase().includes(q) ||
          (d.clientPhone ?? "").toLowerCase().includes(q),
      )
      .slice(0, 4);
    const matchedRequests = requests
      .filter(
        (r) =>
          r.clientName.toLowerCase().includes(q) ||
          r.property.toLowerCase().includes(q),
      )
      .slice(0, 3);
    const matchedAppointments = appointments
      .filter((a) => a.title.toLowerCase().includes(q) || (a.dealLabel ?? "").toLowerCase().includes(q))
      .slice(0, 3);
    const matchedProps = initialData.calculatorProperties
      .filter((p) => p.title.toLowerCase().includes(q) || p.area.toLowerCase().includes(q))
      .slice(0, 3);

    const total =
      matchedDeals.length + matchedRequests.length + matchedAppointments.length + matchedProps.length;
    return { matchedDeals, matchedRequests, matchedAppointments, matchedProps, total };
  }, [searchQuery, deals, requests, appointments, initialData.calculatorProperties]);

  const selectedDeal = useMemo(
    () => deals.find((d) => d.id === selectedDealId) ?? null,
    [deals, selectedDealId],
  );

  const openFollowUpsCount = followUps.filter((f) => !f.completed && f.urgency !== "on_track").length;
  const openRequestsCount = requests.filter((r) => r.status === "Assigned").length;
  const unreadNotificationsCount = notifications.filter((n) => n.unread).length;
  const activeTransactionsCount = activeNonArchivedDeals.filter((d) => d.stage !== "Closed").length;
  const activePipelineVolume = activeNonArchivedDeals
    .filter((d) => d.stage !== "Closed")
    .reduce((s, d) => s + d.price, 0);
  const filteredPipelineTotal = filteredDeals.reduce((sum, d) => sum + d.price, 0);

  async function handleAdvanceStage(dealId: string) {
    const deal = deals.find((d) => d.id === dealId);
    if (!deal) return;
    const idx = PIPELINE_STAGES.indexOf(deal.stage);
    if (idx >= PIPELINE_STAGES.length - 1) {
      showToast(`${deal.property} is already marked Closed.`);
      return;
    }
    const nextStage = PIPELINE_STAGES[idx + 1];
    const res = await advanceStage(dealId, nextStage);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId
          ? {
              ...d,
              stage: nextStage,
              probability: Math.min(100, d.probability + 15),
              notes: [`Today: Advanced stage to ${nextStage}.`, ...d.notes],
            }
          : d,
      ),
    );
    showToast(`Deal advanced to "${nextStage}" for ${deal.buyer}.`);
    router.refresh();
  }

  async function handleToggleArchive(dealId: string, archived: boolean) {
    const target = deals.find((d) => d.id === dealId);
    const res = await setTransactionArchived(dealId, archived);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, isArchived: archived } : d)));
    showToast(
      archived
        ? `Archived "${target?.buyer ?? "deal"}" from active pipeline.`
        : `Restored "${target?.buyer ?? "deal"}" to active pipeline.`,
    );
    router.refresh();
  }

  async function handleLogNote(dealId: string, customBody?: string) {
    const noteBody = customBody ?? `Follow-up logged by ${agentProfile.name} — client contacted.`;
    const res = await addNote(dealId, noteBody);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId
          ? {
              ...d,
              daysSinceContact: 0,
              followUpUrgency: "on_track",
              notes: [`Today: ${noteBody}`, ...d.notes],
            }
          : d,
      ),
    );
    setFollowUps((prev) => prev.map((f) => (f.id === dealId ? { ...f, completed: true } : f)));
    showToast("Touchpoint saved to client dossier.");
    router.refresh();
  }

  async function handleCreateDeal(input: CreateDealModalInput) {
    const res = await addManualClient({
      name: input.buyer,
      phone: input.phone,
      email: input.email,
      type: input.type,
      interest: `${input.property} (${input.enclave})`,
      stage: input.stage,
      dealValue: input.price,
      note: input.note,
    });
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    showToast(`New client "${input.buyer}" saved to pipeline.`);
    router.refresh();
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    const records = csvToRecords(text);
    const rows = records.map((r) => ({
      name: r.name ?? "",
      phone: r.phone,
      email: r.email,
      type: r.type,
      interest: r.interest,
      stage: r.stage,
      temperature: r.temperature,
    }));
    const res = await addManualClientsBulk(rows);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    showToast(`Imported ${res.count} client${res.count === 1 ? "" : "s"} from CSV.`);
    router.refresh();
  }

  async function handleAcceptRequest(reqId: string) {
    const target = requests.find((r) => r.id === reqId);
    const res = await acceptRequest(reqId);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, status: "Accepted" } : r)));
    if (target) showToast(`Accepted lead from ${target.clientName} — added to New Lead pipeline.`);
    router.refresh();
  }

  async function handleDeclineRequest(reqId: string) {
    const target = requests.find((r) => r.id === reqId);
    const res = await declineRequest(reqId);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setRequests((prev) => prev.filter((r) => r.id !== reqId));
    if (target) showToast(`Declined lead from ${target.clientName} — rotated to next advisor.`);
    router.refresh();
  }

  async function handleNotificationClick(n: DashboardInitialData["notifications"][number]) {
    if (n.unread) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item)),
      );
      await markNotificationRead(n.id);
    }
    setNotifOpen(false);
    if (n.dealId) {
      setSelectedDealId(n.dealId);
    } else if (n.targetTab) {
      navigateToTab(n.targetTab);
    }
  }

  async function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    await markAllNotificationsRead();
    showToast("All notifications marked as read.");
    router.refresh();
  }

  async function handleToggleAgendaItem(itemId: string, currentCompleted: boolean) {
    const next = !currentCompleted;
    setAgenda((prev) => prev.map((a) => (a.id === itemId ? { ...a, completed: next } : a)));
    const res = await toggleAppointmentDone(itemId, next);
    if (!res.ok) {
      setAgenda((prev) => prev.map((a) => (a.id === itemId ? { ...a, completed: currentCompleted } : a)));
      showToast(res.error);
      return;
    }
    router.refresh();
  }

  async function handleLogFollowUp(taskId: string) {
    await handleLogNote(taskId, "Follow-up logged from priority queue.");
  }

  function handlePendingDocsKpiClick() {
    setPendingDocsOpen(true);
  }

  function handleFollowUpsKpiClick() {
    navigateToTab("clients", { clientFilter: dealsWithDueFollowUps.length > 0 ? "follow-ups" : "all" });
  }

  async function handleEnableBrowserAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast("Browser notifications are not supported in this browser.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      new Notification("Housus CRM Alerts Enabled", {
        body: `You have ${unreadNotificationsCount} unread notification${unreadNotificationsCount === 1 ? "" : "s"}.`,
      });
      showToast("Website browser alerts enabled.");
    } else {
      showToast("Browser notification permission was not granted.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: "overview", label: "Home", icon: Home },
    { id: "pipeline", label: "Pipeline", icon: GitBranch, badge: activeNonArchivedDeals.length },
    { id: "clients", label: "Clients", icon: Users, badge: activeNonArchivedDeals.length },
    { id: "calendar", label: "Calendar", icon: CalendarDays, badge: appointments.length },
    { id: "calculator", label: "Calculator", icon: Calculator },
    { id: "requests", label: "Incoming Requests", icon: Inbox, badge: openRequestsCount },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotificationsCount },
    { id: "profile", label: "Profile", icon: User },
  ];

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const draggingStage = deals.find((d) => d.id === draggingDealId)?.stage ?? null;

  return (
    <div className="paper-texture flex min-h-screen flex-col bg-bone text-onyx selection:bg-oxblood selection:text-[#E8DED2] lg:flex-row">
      {/* MOBILE HEADER (Single sticky bar on mobile — prevents double-sticky overlap & clipping!) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-taupe/20 bg-mahogany px-5 py-3 text-[#E8DED2] lg:hidden">
        <a
          href="/dashboard"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              navigateToTab("overview");
            }
          }}
          className="flex items-center gap-3"
        >
          <Image
            src={logoBlownUp}
            alt="Housus Real Estate"
            width={40}
            height={40}
            className="h-10 w-10 object-contain"
          />
          <span className="micro-label text-[10px] text-taupe">Agent Desk</span>
        </a>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-md bg-oxblood px-3 py-1.5 micro-label text-[9px] text-[#E8DED2]"
          >
            + Lead
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open Navigation"
            className="rounded-md border border-taupe/30 p-2 text-[#E8DED2] transition hover:bg-oxblood"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-onyx/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-72 shrink-0 flex-col justify-between overflow-hidden border-r border-taupe/20 bg-mahogany text-[#E8DED2] transition-all duration-300 ease-in-out lg:sticky lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarOpen ? "lg:w-72 lg:opacity-100" : "lg:w-0 lg:border-r-0 lg:opacity-0"}`}
      >
        <div>
          <div className="relative flex flex-col items-center border-b border-taupe/15 px-7 pb-6 pt-6 text-center">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Navigation"
              className="absolute right-4 top-4 p-1 text-taupe hover:text-[#E8DED2] lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            <a
              href="/dashboard"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  navigateToTab("overview");
                }
              }}
            >
              <Image
                src={logoBlownUp}
                alt="Housus Real Estate"
                width={140}
                height={140}
                priority
                className="h-28 w-auto object-contain"
              />
            </a>
            <div className="mt-2 h-px w-10 bg-taupe/35" />
            <span className="mt-2.5 text-[10px] uppercase tracking-[0.14em] text-taupe/80">
              Kuala Lumpur Agent Desk
            </span>
          </div>

          <nav className="space-y-1.5 px-4 py-6" aria-label="Agent CRM">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <a
                  key={item.id}
                  href={TAB_PATHS[item.id]}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                      e.preventDefault();
                      navigateToTab(item.id);
                    }
                  }}
                  className={`relative flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-left transition-colors duration-200 ${
                    isActive
                      ? "text-[#E8DED2]"
                      : "text-taupe hover:bg-oxblood/40 hover:text-[#E8DED2]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ duration: reduce ? 0 : 0.38, ease: [0.4, 0, 0.2, 1] }}
                      className="absolute inset-0 rounded-lg border border-taupe/25 bg-oxblood shadow-sm"
                      aria-hidden
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-3.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="micro-label text-[11px] tracking-[0.15em]">
                      {item.label}
                    </span>
                  </div>
                  {isActive ? (
                    <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#E8DED2]" />
                  ) : item.badge !== undefined && item.badge > 0 ? (
                    <span className="relative z-10 text-[10px] tabular-nums text-taupe/70">{item.badge}</span>
                  ) : null}
                </a>
              );
            })}
          </nav>
        </div>

        {/* Bottom Agent Profile Card */}
        <div className="border-t border-taupe/15 bg-onyx/25 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="relative shrink-0">
                {agentProfile.photoUrl ? (
                  <img
                    src={agentProfile.photoUrl}
                    alt={agentProfile.name}
                    className="h-11 w-11 rounded-full border border-taupe/40 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-taupe/40 bg-oxblood font-serif text-lg tracking-wider text-[#E8DED2]">
                    {agentProfile.initials}
                  </div>
                )}
                <span
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-mahogany"
                  title="Active on Agent Desk"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-base leading-tight text-[#E8DED2]">
                  {agentProfile.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-taupe">
                  {agentProfile.title}
                </p>
                <p className="micro-label mt-1 text-[8px] text-taupe/70">
                  {agentProfile.license}
                </p>
              </div>
            </div>
          </div>

          {agentProfile.rawRole === "admin" && (
            <Link
              href="/admin"
              className="mt-3 flex items-center justify-between rounded-lg border border-taupe/25 bg-oxblood/50 px-3 py-2 micro-label text-[8px] text-[#E8DED2] transition hover:bg-oxblood"
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3 w-3" />
                Switch to Admin Console
              </span>
              <span>→</span>
            </Link>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-taupe/15 pt-2.5">
            <span className="micro-label text-[8px] text-taupe/70">{agentProfile.role}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="cursor-pointer micro-label text-[8px] text-taupe hover:text-[#E8DED2] hover:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        {/* TOP EDITORIAL HEADER BAR (Sticky ONLY on lg+ so mobile never suffers double-sticky overlap!) */}
        <div className="bg-bone/95 px-5 py-5 backdrop-blur-md hairline-b sm:px-8 lg:sticky lg:top-0 lg:z-20 lg:px-10">
          <div className="mx-auto flex max-w-[1680px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                className="mt-0.5 hidden cursor-pointer rounded-lg bg-alabaster/85 p-2 text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood lg:inline-flex"
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" aria-hidden />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden />
                )}
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="micro-label text-oxblood">Kuala Lumpur Agent Desk</span>
                  <span className="text-taupe">•</span>
                  <span className="text-xs tracking-wide text-onyx/65">{todayFormatted}</span>
                </div>
                <h1 className="mt-0.5 font-serif text-2xl font-medium tracking-tight text-onyx sm:text-3xl">
                  {TAB_TITLES[activeTab]}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* GLOBAL SEARCH OMNIBOX */}
              <div ref={searchBoxRef} className="relative flex-1 sm:w-80 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-onyx/45"
                  aria-hidden
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search clients, deals, requests (⌘K)..."
                  className="w-full rounded-lg bg-alabaster/85 py-2.5 pl-10 pr-8 text-xs text-onyx hairline-border placeholder:text-onyx/45 transition focus:border-oxblood focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 text-onyx/45 hover:text-onyx"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {searchFocused && omniboxResults && (
                  <div className="absolute left-0 right-0 z-40 mt-2 max-h-96 overflow-y-auto rounded-xl bg-alabaster shadow-2xl hairline-border">
                    {omniboxResults.total === 0 ? (
                      <p className="px-4 py-4 text-xs text-onyx/60">
                        No matching clients, deals, requests, or appointments.
                      </p>
                    ) : (
                      <div className="divide-y divide-line">
                        {omniboxResults.matchedDeals.length > 0 && (
                          <div className="p-2">
                            <span className="block px-2 py-1 micro-label text-[8px] text-oxblood">
                              Clients &amp; Deals
                            </span>
                            {omniboxResults.matchedDeals.map((d) => (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  setSelectedDealId(d.id);
                                  setSearchFocused(false);
                                }}
                                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-bone"
                              >
                                <div>
                                  <p className="font-medium text-onyx">{d.buyer}</p>
                                  <p className="text-[11px] text-onyx/60">
                                    {d.property} • {d.enclave}
                                  </p>
                                </div>
                                <span className="rounded-full bg-bone px-2 py-0.5 micro-label text-[8px] text-onyx hairline-border">
                                  {d.stage}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {omniboxResults.matchedRequests.length > 0 && (
                          <div className="p-2">
                            <span className="block px-2 py-1 micro-label text-[8px] text-oxblood">
                              Incoming Requests
                            </span>
                            {omniboxResults.matchedRequests.map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => {
                                  navigateToTab("requests");
                                  setSearchFocused(false);
                                }}
                                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-bone"
                              >
                                <div>
                                  <p className="font-medium text-onyx">{r.clientName}</p>
                                  <p className="text-[11px] text-onyx/60">{r.property}</p>
                                </div>
                                <span className="micro-label text-[8px] text-oxblood">{r.status}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {omniboxResults.matchedAppointments.length > 0 && (
                          <div className="p-2">
                            <span className="block px-2 py-1 micro-label text-[8px] text-oxblood">
                              Calendar Appointments
                            </span>
                            {omniboxResults.matchedAppointments.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => {
                                  navigateToTab("calendar");
                                  setSearchFocused(false);
                                }}
                                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-bone"
                              >
                                <span className="truncate font-medium text-onyx">{a.title}</span>
                                <span className="shrink-0 text-[11px] text-onyx/55">{a.type}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {omniboxResults.matchedProps.length > 0 && (
                          <div className="p-2">
                            <span className="block px-2 py-1 micro-label text-[8px] text-oxblood">
                              Loan Calculator Projects
                            </span>
                            {omniboxResults.matchedProps.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  navigateToTab("calculator");
                                  setSearchFocused(false);
                                }}
                                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-bone"
                              >
                                <span className="font-medium text-onyx">{p.title}</span>
                                <span className="text-[11px] text-onyx/55">{p.area}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* NOTIFICATIONS BELL */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative cursor-pointer rounded-lg bg-alabaster/85 p-2.5 text-onyx/80 hairline-border transition hover:border-oxblood hover:text-oxblood"
                >
                  <Bell className="h-4 w-4" aria-hidden />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-oxblood" />
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: reduce ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 z-40 mt-2 w-80 origin-top-right overflow-hidden rounded-xl bg-alabaster shadow-2xl hairline-border sm:w-96"
                    >
                      <div className="flex items-center justify-between bg-bone/70 px-4 py-3 hairline-b">
                        <span className="micro-label text-[9px] text-oxblood">
                          Notifications ({unreadNotificationsCount} unread)
                        </span>
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="cursor-pointer micro-label text-[8px] text-onyx/65 hover:text-oxblood hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-80 divide-y divide-taupe/25 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-onyx/55">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className={`flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-left transition hover:bg-bone/65 ${
                                n.unread ? "bg-alabaster" : "bg-alabaster/60"
                              }`}
                            >
                              <span
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                  n.unread ? "bg-oxblood" : "bg-transparent"
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium leading-snug text-onyx">
                                  {n.title}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-onyx/65">
                                  {n.detail}
                                </p>
                                <div className="mt-1 flex items-center justify-between">
                                  <span className="micro-label text-[8px] text-onyx/45">
                                    {n.time}
                                  </span>
                                  {(n.dealId || n.targetTab) && (
                                    <span className="micro-label text-[8px] text-oxblood">
                                      Open →
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="bg-bone/50 px-4 py-2.5 text-right hairline-t">
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigateToTab("notifications");
                          }}
                          className="cursor-pointer micro-label text-[9px] text-oxblood hover:underline"
                        >
                          View all notifications →
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="hidden cursor-pointer items-center gap-2 rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[10px] tracking-[0.16em] text-[#E8DED2] shadow-sm transition hover:bg-mahogany sm:inline-flex"
              >
                <span className="text-sm font-light leading-none">+</span>
                <span>New Lead</span>
              </button>
            </div>
          </div>
        </div>

        {/* DYNAMIC VIEW CONTAINER */}
        <div className="mx-auto w-full max-w-[1680px] flex-1 space-y-8 px-5 py-7 sm:px-8 lg:px-10">
          {activeTab === "overview" && (
            <section className="space-y-8">
              {/* 4 ALL-CLICKABLE KPI METRIC CARDS */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {/* 1. New Leads */}
                <button
                  type="button"
                  onClick={() => navigateToTab("requests")}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/55"
                >
                  <div className="flex items-center justify-between">
                    <span className="micro-label whitespace-nowrap text-onyx/60">New Leads</span>
                    <span className="micro-label text-[8px] text-oxblood opacity-80 group-hover:underline">
                      Inbox →
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-medium tabular-nums text-onyx sm:text-5xl">
                      {openRequestsCount}
                    </span>
                    <span className="text-xs text-onyx/55">Awaiting Accept</span>
                  </div>
                  <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
                    <span>Website • WhatsApp • Ads</span>
                  </div>
                </button>

                {/* 2. Active Transactions */}
                <button
                  type="button"
                  onClick={() => navigateToTab("pipeline")}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/55"
                >
                  <div className="flex items-center justify-between">
                    <span className="micro-label whitespace-nowrap text-onyx/60">
                      Active Transactions
                    </span>
                    <span className="micro-label text-[8px] text-oxblood opacity-80 group-hover:underline">
                      Pipeline →
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-medium tabular-nums text-oxblood sm:text-5xl">
                      {activeTransactionsCount}
                    </span>
                    <span className="text-xs text-onyx/55">In Pipeline</span>
                  </div>
                  <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
                    <span>
                      <strong className="font-medium tabular-nums text-onyx">
                        {formatMYR(activePipelineVolume)}
                      </strong>{" "}
                      volume
                    </span>
                  </div>
                </button>

                {/* 3. Pending Docs (CLICKABLE -> drills directly into client(s) with pending files!) */}
                <button
                  type="button"
                  onClick={handlePendingDocsKpiClick}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/55"
                >
                  <div className="flex items-center justify-between">
                    <span className="micro-label whitespace-nowrap text-onyx/60">Pending Docs</span>
                    <span className="micro-label text-[8px] text-oxblood opacity-80 group-hover:underline">
                      Checklist →
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-medium tabular-nums text-onyx sm:text-5xl">
                      {totalPendingDocsCount}
                    </span>
                    <span className="text-xs text-onyx/55">
                      {totalPendingDocsCount === 1 ? "File Due" : "Files Due"}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 pt-3 hairline-t">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-taupe/25">
                      <div
                        className="h-full rounded-full bg-oxblood"
                        style={{ width: `${Math.min(100, totalPendingDocsCount * 35)}%` }}
                      />
                    </div>
                    <div className="flex justify-between gap-2 text-[11px] tabular-nums text-onyx/65">
                      <span className="truncate">
                        {dealsWithPendingDocs.length === 1
                          ? `${dealsWithPendingDocs[0].buyer} (${dealsWithPendingDocs[0].pendingDocNames[0]})`
                          : dealsWithPendingDocs.length > 1
                            ? `${dealsWithPendingDocs.length} clients awaiting docs`
                            : "All checklists verified"}
                      </span>
                      <span className="shrink-0 font-medium text-oxblood">
                        {totalPendingDocsCount} Pending
                      </span>
                    </div>
                  </div>
                </button>

                {/* 4. Follow-Ups Due (CLICKABLE -> opens actionable Follow-Ups client queue!) */}
                <button
                  type="button"
                  onClick={handleFollowUpsKpiClick}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/55"
                >
                  <div className="flex items-center justify-between">
                    <span className="micro-label whitespace-nowrap text-onyx/60">
                      Follow-Ups Due
                    </span>
                    <span className="micro-label text-[8px] text-oxblood opacity-80 group-hover:underline">
                      Review Queue →
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span
                      className={`font-serif text-4xl font-medium tabular-nums sm:text-5xl ${
                        dealsWithDueFollowUps.length > 0 ? "text-oxblood" : "text-onyx"
                      }`}
                    >
                      {dealsWithDueFollowUps.length}
                    </span>
                    <span className="text-xs text-onyx/55">Priority Leads</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between pt-3 text-xs text-onyx/65 hairline-t">
                    <span className="truncate">
                      {dealsWithDueFollowUps[0]
                        ? `Next: ${dealsWithDueFollowUps[0].buyer} (${dealsWithDueFollowUps[0].daysSinceContact}d)`
                        : "Hot & Warm Leads"}
                    </span>
                    <span className="shrink-0 font-medium text-oxblood">Act Now →</span>
                  </div>
                </button>
              </div>

              {/* PRIMARY 2/3 + 1/3 WORKSPACE */}
              <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-12">
                {/* LEFT COLUMN (8 cols) */}
                <div className="space-y-7 xl:col-span-8">
                  {/* ACTIVE DEAL PIPELINE LEDGER */}
                  <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
                    <div className="flex flex-col gap-4 p-6 hairline-b sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <span className="micro-label text-oxblood">Transaction Ledger</span>
                        <h2 className="mt-0.5 font-serif text-2xl text-onyx">
                          Active Deal Pipeline
                        </h2>
                      </div>
                      <StageFilterPills
                        stages={["All", ...PIPELINE_STAGES]}
                        active={stageFilter}
                        totalCount={activeNonArchivedDeals.length}
                        layoutId="overview-stage-pill"
                        onSelect={setStageFilter}
                      />
                    </div>

                    {/* MOBILE STACKED CARDS (< md) */}
                    <div className="divide-y divide-taupe/25 md:hidden">
                      {filteredDeals.length === 0 ? (
                        <p className="px-6 py-8 text-center text-xs text-onyx/55">
                          No active deals match the selected filter.
                        </p>
                      ) : (
                        filteredDeals.map((deal) => (
                          <button
                            key={deal.id}
                            type="button"
                            onClick={() => setSelectedDealId(deal.id)}
                            className="flex w-full cursor-pointer flex-col gap-2.5 p-5 text-left transition hover:bg-bone/60"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-serif text-lg font-medium text-onyx">
                                  {deal.buyer}
                                </div>
                                <div className="text-xs text-onyx/70">
                                  {deal.property} • {deal.enclave}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 micro-label text-[8px] ${STAGE_BADGE[deal.stage]}`}
                              >
                                {deal.stage}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs pt-1">
                              <span className="font-medium tabular-nums text-onyx">
                                {formatMYR(deal.price)}
                              </span>
                              <span className="font-semibold tabular-nums text-oxblood">
                                Fee: {formatMYR(deal.fee)} ({deal.probability}%)
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>

                    {/* DESKTOP TABLE (md+) */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-bone/50 hairline-b">
                            <th className="px-6 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                              Property &amp; Enclave
                            </th>
                            <th className="px-4 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                              Client
                            </th>
                            <th className="px-4 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                              Stage
                            </th>
                            <th className="px-4 py-3.5 text-right micro-label text-[9px] font-medium text-onyx/55">
                              Price (MYR)
                            </th>
                            <th className="px-6 py-3.5 text-right micro-label text-[9px] font-medium text-onyx/55">
                              Est. Fee / Prob.
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-taupe/25 text-sm">
                          {filteredDeals.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-6 py-10 text-center text-xs text-onyx/55"
                              >
                                No active deals match the selected filter.
                              </td>
                            </tr>
                          ) : (
                            filteredDeals.map((deal) => (
                              <tr
                                key={deal.id}
                                onClick={() => setSelectedDealId(deal.id)}
                                className="group cursor-pointer transition hover:bg-bone/65"
                              >
                                <td className="px-6 py-4">
                                  <div className="font-serif text-[17px] font-medium leading-snug text-onyx transition group-hover:text-oxblood">
                                    {deal.property}
                                  </div>
                                  <div className="mt-1 flex items-center gap-2 micro-label text-[8px] text-onyx/55">
                                    <span>{deal.enclave}</span>
                                    <span>•</span>
                                    <span>{deal.shortRef}</span>
                                    {deal.pendingDocsCount > 0 && (
                                      <span className="rounded-full bg-oxblood/12 px-2 py-0.5 text-oxblood">
                                        {deal.pendingDocsCount} doc due
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-4">
                                  <div className="text-xs font-medium text-onyx">{deal.buyer}</div>
                                  <div className="mt-0.5 text-[11px] text-onyx/55">
                                    {deal.buyerOrigin}
                                  </div>
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-block whitespace-nowrap rounded-full px-3 py-1 micro-label text-[8px] ${STAGE_BADGE[deal.stage]}`}
                                  >
                                    {deal.stage}
                                  </span>
                                </td>
                                <td className="px-4 py-4 text-right font-medium tabular-nums text-onyx">
                                  {formatMYR(deal.price)}
                                </td>
                                <td className="px-6 py-4 text-right tabular-nums">
                                  <div className="text-xs font-semibold text-oxblood">
                                    {formatMYR(deal.fee)}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-onyx/55">
                                    {deal.probability}% Prob.
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-bone/45 px-6 py-3.5 text-xs text-onyx/60 hairline-t">
                      <span>Select any deal to open the client &amp; transaction dossier.</span>
                      <span className="font-medium tabular-nums text-onyx">
                        Filtered Pipeline Volume: {formatMYR(filteredPipelineTotal)}
                      </span>
                    </div>
                  </div>

                  {/* ACTIVE LISTINGS SPOTLIGHT */}
                  <div className="space-y-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="micro-label text-oxblood">
                          Curated Homes • Timeless Investments
                        </span>
                        <h2 className="mt-0.5 font-serif text-2xl text-onyx">
                          Active Listings Spotlight
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateToTab("calendar")}
                        className="cursor-pointer micro-label text-[10px] text-oxblood hover:underline"
                      >
                        Schedule Viewing →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                      {initialData.spotlights.length === 0 ? (
                        <div className="col-span-full rounded-xl bg-alabaster/90 p-6 text-xs text-onyx/65 hairline-border">
                          No featured listings available yet.
                        </div>
                      ) : (
                        initialData.spotlights.slice(0, 3).map((item) => (
                          <article
                            key={item.id}
                            className="group flex flex-col justify-between overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border transition hover:border-oxblood/50"
                          >
                            <div className="relative flex h-44 flex-col justify-between overflow-hidden bg-gradient-to-br from-mahogany to-onyx p-5 text-[#E8DED2]">
                              <div
                                className="pointer-events-none absolute inset-0 opacity-15"
                                style={{
                                  backgroundImage:
                                    "linear-gradient(to right, #EFE6DA 1px, transparent 1px), linear-gradient(to bottom, #EFE6DA 1px, transparent 1px)",
                                  backgroundSize: "36px 36px",
                                }}
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="rounded-full border border-taupe/35 bg-onyx/45 px-2.5 py-1 micro-label text-[8px] text-[#E8DED2] backdrop-blur-xs">
                                  {item.enclave}
                                </span>
                                <span className="rounded bg-onyx/35 px-2 py-0.5 text-[10px] text-[#E8DED2]/85">
                                  Available
                                </span>
                              </div>
                              <div className="relative z-10">
                                <p className="mb-1 line-clamp-1 micro-label text-[8px] text-taupe">
                                  {item.subtitle || "Featured Launch"}
                                </p>
                                <h3 className="font-serif text-xl leading-snug text-[#E8DED2] transition-transform group-hover:translate-x-0.5">
                                  {item.title}
                                </h3>
                              </div>
                            </div>

                            <div className="flex flex-1 flex-col justify-between space-y-3 p-5">
                              <div>
                                <div className="font-serif text-2xl font-medium tabular-nums text-oxblood">
                                  {item.price}
                                </div>
                                <p className="mt-1 text-xs text-onyx/70">{item.specs}</p>
                              </div>
                              <div className="flex items-center justify-between pt-3 text-[11px] text-onyx/55 hairline-t">
                                <button
                                  type="button"
                                  onClick={() => navigateToTab("calculator")}
                                  className="cursor-pointer micro-label text-[9px] text-onyx/70 hover:text-oxblood hover:underline"
                                >
                                  Calculate Loan
                                </button>
                                <Link
                                  href={`/properties/${item.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 micro-label text-[9px] text-oxblood hover:underline"
                                >
                                  View Property
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              </div>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (4 cols) */}
                <div className="space-y-7 xl:col-span-4">
                  {/* TODAY'S AGENDA (Persisted completion + Client/Calendar drill-down!) */}
                  <div className="rounded-xl border border-taupe/20 bg-mahogany p-6 text-[#E8DED2] shadow-editorial">
                    <div className="flex items-center justify-between border-b border-taupe/20 pb-4">
                      <div>
                        <span className="micro-label text-[9px] text-taupe">Daily Schedule</span>
                        <h2 className="mt-0.5 font-serif text-2xl text-[#E8DED2]">
                          Today&apos;s Agenda
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateToTab("calendar")}
                        className="cursor-pointer rounded-full bg-bone px-3 py-1.5 micro-label text-[9px] text-mahogany transition hover:bg-alabaster"
                      >
                        Calendar →
                      </button>
                    </div>

                    <div className="mt-5 space-y-3.5">
                      {agenda.length === 0 ? (
                        <p className="rounded-lg border border-taupe/15 bg-onyx/25 p-3.5 text-xs text-taupe">
                          No viewings or calls scheduled for today.
                        </p>
                      ) : (
                        agenda.map((item) => (
                          <div
                            key={item.id}
                            className="flex w-full items-start gap-3.5 rounded-lg border border-taupe/20 bg-onyx/25 p-3 text-left transition hover:bg-onyx/40"
                          >
                            <button
                              type="button"
                              aria-label={item.completed ? "Mark incomplete" : "Mark completed"}
                              onClick={() => handleToggleAgendaItem(item.id, item.completed)}
                              className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
                                item.completed
                                  ? "border-[#E8DED2] bg-[#E8DED2] text-mahogany"
                                  : "border-taupe/70 hover:border-[#E8DED2]"
                              }`}
                            >
                              {item.completed && <Check className="h-3 w-3" aria-hidden />}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (item.dealId) setSelectedDealId(item.dealId);
                                else navigateToTab("calendar");
                              }}
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <div className="flex items-center justify-between gap-2 micro-label text-[9px] tabular-nums text-taupe">
                                <span>
                                  {item.time} • {item.type}
                                </span>
                                <span className="text-[8px] text-[#E8DED2]/75">
                                  {item.dealId ? "Client →" : "Edit →"}
                                </span>
                              </div>
                              <p
                                className={`mt-0.5 text-xs font-medium leading-snug ${
                                  item.completed
                                    ? "text-taupe/85 line-through"
                                    : "text-[#E8DED2] hover:underline"
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-taupe/85">{item.meta}</p>
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* PRIORITY FOLLOW-UPS */}
                  <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
                    <div className="flex items-center justify-between pb-4 hairline-b">
                      <div>
                        <span className="micro-label text-[9px] text-oxblood">Action Required</span>
                        <h2 className="mt-0.5 font-serif text-xl text-onyx">
                          Priority Follow-Ups
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={handleFollowUpsKpiClick}
                        className="cursor-pointer rounded-full bg-oxblood/10 px-2.5 py-1 micro-label text-[9px] tabular-nums text-oxblood hover:bg-oxblood/20"
                      >
                        {openFollowUpsCount} Due →
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      {followUps.length === 0 ? (
                        <p className="rounded-lg bg-bone/55 p-4 text-xs text-onyx/60 hairline-border">
                          All active leads are up to date.
                        </p>
                      ) : (
                        followUps.slice(0, 6).map((task) => {
                          const urgencyBadge =
                            task.urgency === "overdue"
                              ? "bg-oxblood text-[#E8DED2]"
                              : task.urgency === "due_soon"
                                ? "bg-mahogany/15 text-mahogany"
                                : "bg-bone text-onyx/65 hairline-border";
                          return (
                            <div
                              key={task.id}
                              className="flex w-full items-start gap-3 rounded-lg bg-bone/55 p-3 text-left hairline-border transition hover:bg-bone"
                            >
                              <button
                                type="button"
                                onClick={() => handleLogFollowUp(task.id)}
                                title="Log follow-up & update last contacted"
                                className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border ${
                                  task.completed
                                    ? "border-oxblood bg-oxblood text-[#E8DED2]"
                                    : "border-onyx/35 hover:border-oxblood"
                                }`}
                              >
                                {task.completed && <Check className="h-3 w-3" aria-hidden />}
                              </button>
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDealId(task.id)}
                                  className={`cursor-pointer text-left text-xs font-medium leading-snug hover:text-oxblood hover:underline ${
                                    task.completed ? "text-onyx/45 line-through" : "text-onyx"
                                  }`}
                                >
                                  {task.title}
                                </button>
                                <p className="mt-0.5 text-[11px] text-onyx/60">
                                  {task.recommendedAction}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                  <span
                                    className={`inline-block rounded-full px-2 py-0.5 micro-label text-[8px] ${urgencyBadge}`}
                                  >
                                    {task.tag}
                                  </span>
                                  {!task.completed && (
                                    <button
                                      type="button"
                                      onClick={() => handleLogFollowUp(task.id)}
                                      className="cursor-pointer micro-label text-[8px] text-oxblood hover:underline"
                                    >
                                      Log Follow-Up
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDealId(task.id)}
                                    className="cursor-pointer micro-label text-[8px] text-onyx/65 hover:text-oxblood hover:underline"
                                  >
                                    Open Client →
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* ENCLAVE ACTIVITY (CLICKABLE -> filters Pipeline by enclave!) */}
                  <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
                    <div className="pb-4 hairline-b">
                      <span className="micro-label text-[9px] text-oxblood">
                        Kuala Lumpur Prime
                      </span>
                      <h2 className="mt-0.5 font-serif text-xl text-onyx">Enclave Activity</h2>
                    </div>

                    <div className="mt-5 space-y-3">
                      {initialData.enclaveActivity.length === 0 ? (
                        <p className="text-xs text-onyx/60">No active deals by enclave yet.</p>
                      ) : (
                        (() => {
                          const maxVol = Math.max(
                            1,
                            ...initialData.enclaveActivity.map((r) => r.volume || r.active),
                          );
                          return initialData.enclaveActivity.map((row) => {
                            const metric = row.volume > 0 ? row.volume : row.active;
                            const pct = Math.max(12, Math.round((metric / maxVol) * 100));
                            return (
                              <button
                                key={row.enclave}
                                type="button"
                                onClick={() =>
                                  navigateToTab("pipeline", { enclave: row.enclave })
                                }
                                className="group block w-full cursor-pointer rounded-lg p-1.5 text-left transition hover:bg-bone/65"
                              >
                                <div className="mb-1.5 flex justify-between text-xs">
                                  <span className="font-medium text-onyx group-hover:text-oxblood">
                                    {row.enclave} →
                                  </span>
                                  <span className="tabular-nums text-onyx/75">
                                    {row.active} {row.active === 1 ? "deal" : "deals"}
                                    {row.volume > 0 ? ` • ${formatMYR(row.volume)}` : ""}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-taupe/25">
                                  <div
                                    className="h-full rounded-full bg-oxblood"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          });
                        })()
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* PIPELINE TAB (KANBAN BOARD + TABLE VIEW + ARCHIVED TOGGLE) */}
          {activeTab === "pipeline" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 hairline-b">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg bg-alabaster p-1 hairline-border">
                    <button
                      type="button"
                      onClick={() => setPipelineView("board")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 micro-label text-[9px] transition ${
                        pipelineView === "board"
                          ? "bg-mahogany text-[#E8DED2]"
                          : "text-onyx/65 hover:text-onyx"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Board
                    </button>
                    <button
                      type="button"
                      onClick={() => setPipelineView("table")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 micro-label text-[9px] transition ${
                        pipelineView === "table"
                          ? "bg-mahogany text-[#E8DED2]"
                          : "text-onyx/65 hover:text-onyx"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      Table
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowArchivedPipeline((v) => !v)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 micro-label text-[9px] hairline-border transition ${
                      showArchivedPipeline
                        ? "bg-oxblood text-[#E8DED2]"
                        : "bg-bone text-onyx/70 hover:text-oxblood"
                    }`}
                  >
                    {showArchivedPipeline
                      ? `Viewing Archived (${archivedDeals.length})`
                      : `Archived (${archivedDeals.length})`}
                  </button>

                  {enclaveFilter && (
                    <button
                      type="button"
                      onClick={() => setEnclaveFilter(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-oxblood/12 px-3 py-1.5 micro-label text-[9px] text-oxblood"
                    >
                      Enclave: {enclaveFilter}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {pipelineView === "table" && (
                  <StageFilterPills
                    stages={["All", ...PIPELINE_STAGES]}
                    active={stageFilter}
                    totalCount={
                      showArchivedPipeline ? archivedDeals.length : activeNonArchivedDeals.length
                    }
                    layoutId="pipeline-stage-pill"
                    onSelect={setStageFilter}
                  />
                )}
              </div>

              {pipelineView === "board" ? (
                <div className="grid grid-cols-1 gap-4 md:flex md:items-stretch md:gap-4 md:overflow-x-auto md:pb-4">
                  {PIPELINE_STAGES.map((stage) => {
                    const stageDeals = filteredDeals.filter((d) => d.stage === stage);
                    const stageVol = stageDeals.reduce((s, d) => s + d.price, 0);
                    const canDropHere =
                      draggingStage !== null && canAdvance(draggingStage, stage);
                    const stageIdx = PIPELINE_STAGES.indexOf(stage);
                    const nextStage = PIPELINE_STAGES[stageIdx + 1] ?? null;
                    const isEmptyStage = stageDeals.length === 0;

                    return (
                      <div
                        key={stage}
                        onDragOver={(e) => {
                          if (canDropHere) e.preventDefault();
                        }}
                        onDrop={() => {
                          if (draggingDealId && canDropHere) {
                            handleAdvanceStage(draggingDealId);
                          }
                          setDraggingDealId(null);
                        }}
                        className={`flex flex-col rounded-xl bg-alabaster/90 p-4 shadow-editorial hairline-border transition ${
                          isEmptyStage
                            ? "md:min-w-[196px] md:w-52 md:shrink-0"
                            : "md:min-w-[276px] md:flex-1"
                        } ${canDropHere ? "ring-2 ring-oxblood bg-oxblood/5" : ""}`}
                      >
                        <div className="mb-3.5 flex items-start justify-between gap-2 pb-3 hairline-b">
                          <div className="min-w-0">
                            <h3 className="micro-label text-[9px] text-onyx">{stage}</h3>
                            {stageVol > 0 ? (
                              <p className="mt-1 text-xs font-medium tabular-nums text-onyx/65">
                                {formatMYR(stageVol)}
                              </p>
                            ) : (
                              <p className="mt-1 text-[11px] text-onyx/40">RM 0</p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-full bg-bone px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-onyx hairline-border">
                            {stageDeals.length}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col gap-3">
                          {isEmptyStage ? (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-taupe/40 px-3 py-8 text-center text-[11px] text-onyx/45">
                              No deals
                            </div>
                          ) : (
                            stageDeals.map((deal) => {
                              const wa = toWhatsAppHref(deal.clientPhone);
                              return (
                                <div
                                  key={deal.id}
                                  draggable={!deal.isArchived && Boolean(nextStage)}
                                  onDragStart={() => setDraggingDealId(deal.id)}
                                  onDragEnd={() => setDraggingDealId(null)}
                                  className="group flex flex-col justify-between gap-3 rounded-xl bg-bone/65 p-4 hairline-border transition hover:border-oxblood/60 hover:bg-bone"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDealId(deal.id)}
                                    className="cursor-pointer space-y-1.5 text-left"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate micro-label text-[8px] text-onyx/50">
                                        {deal.enclave} • {deal.shortRef}
                                      </span>
                                      {deal.followUpUrgency === "overdue" && (
                                        <span className="shrink-0 rounded-full bg-oxblood px-2 py-0.5 micro-label text-[7px] text-[#E8DED2]">
                                          {deal.daysSinceContact}d quiet
                                        </span>
                                      )}
                                    </div>
                                    <p className="font-serif text-[17px] font-medium leading-snug text-onyx group-hover:text-oxblood">
                                      {deal.buyer}
                                    </p>
                                    <p className="line-clamp-1 text-xs text-onyx/70">
                                      {deal.property}
                                    </p>
                                    {deal.price > 0 && (
                                      <p className="pt-0.5 text-sm font-semibold tabular-nums text-oxblood">
                                        {formatMYR(deal.price)}
                                      </p>
                                    )}
                                    {deal.pendingDocsCount > 0 && (
                                      <span className="inline-flex items-center gap-1 rounded-md bg-oxblood/10 px-2 py-0.5 text-[11px] font-medium text-oxblood">
                                        <FileCheck2 className="h-3 w-3" />
                                        {deal.pendingDocsCount}{" "}
                                        {deal.pendingDocsCount === 1 ? "doc due" : "docs due"}
                                      </span>
                                    )}
                                  </button>

                                  <div className="flex items-center justify-between gap-2 pt-2.5 hairline-t">
                                    <div className="flex items-center gap-2">
                                      {wa && (
                                        <a
                                          href={wa}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Message on WhatsApp"
                                          className="rounded-md p-1 text-onyx/60 transition hover:bg-alabaster hover:text-oxblood"
                                        >
                                          <MessageCircle className="h-3.5 w-3.5" />
                                        </a>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setSelectedDealId(deal.id)}
                                        className="cursor-pointer whitespace-nowrap micro-label text-[8px] text-onyx/65 hover:text-oxblood hover:underline"
                                      >
                                        Dossier
                                      </button>
                                    </div>
                                    {!deal.isArchived && nextStage && (
                                      <button
                                        type="button"
                                        onClick={() => handleAdvanceStage(deal.id)}
                                        className="cursor-pointer whitespace-nowrap rounded-md bg-oxblood px-2.5 py-1.5 micro-label text-[8px] text-[#E8DED2] transition hover:bg-mahogany"
                                      >
                                        {nextStage} →
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
                  {/* Mobile cards */}
                  <div className="divide-y divide-taupe/25 md:hidden">
                    {filteredDeals.length === 0 ? (
                      <p className="px-6 py-8 text-center text-xs text-onyx/55">
                        No deals match the current filter.
                      </p>
                    ) : (
                      filteredDeals.map((deal) => (
                        <button
                          key={deal.id}
                          type="button"
                          onClick={() => setSelectedDealId(deal.id)}
                          className="flex w-full cursor-pointer flex-col gap-2 p-5 text-left transition hover:bg-bone/60"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-serif text-lg font-medium text-onyx">
                                {deal.buyer}
                              </p>
                              <p className="text-xs text-onyx/65">
                                {deal.property} • {deal.shortRef}
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-1 micro-label text-[8px] ${STAGE_BADGE[deal.stage]}`}
                            >
                              {deal.stage}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="tabular-nums text-onyx">{formatMYR(deal.price)}</span>
                            <span className="font-semibold tabular-nums text-oxblood">
                              Fee {formatMYR(deal.fee)}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-bone/50 hairline-b">
                          <th className="px-6 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                            Property &amp; Enclave
                          </th>
                          <th className="px-4 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                            Client
                          </th>
                          <th className="px-4 py-3.5 micro-label text-[9px] font-medium text-onyx/55">
                            Stage
                          </th>
                          <th className="px-4 py-3.5 text-right micro-label text-[9px] font-medium text-onyx/55">
                            Price (MYR)
                          </th>
                          <th className="px-6 py-3.5 text-right micro-label text-[9px] font-medium text-onyx/55">
                            Est. Fee / Prob.
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-taupe/25 text-sm">
                        {filteredDeals.map((deal) => (
                          <tr
                            key={deal.id}
                            onClick={() => setSelectedDealId(deal.id)}
                            className="group cursor-pointer transition hover:bg-bone/65"
                          >
                            <td className="px-6 py-4">
                              <div className="font-serif text-[17px] font-medium text-onyx group-hover:text-oxblood">
                                {deal.property}
                              </div>
                              <div className="mt-1 micro-label text-[8px] text-onyx/55">
                                {deal.enclave} • {deal.shortRef}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-xs font-medium text-onyx">{deal.buyer}</div>
                              <div className="mt-0.5 text-[11px] text-onyx/55">
                                {deal.buyerOrigin}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span
                                className={`inline-block whitespace-nowrap rounded-full px-3 py-1 micro-label text-[8px] ${STAGE_BADGE[deal.stage]}`}
                              >
                                {deal.stage}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-right font-medium tabular-nums text-onyx">
                              {formatMYR(deal.price)}
                            </td>
                            <td className="px-6 py-4 text-right tabular-nums">
                              <div className="text-xs font-semibold text-oxblood">
                                {formatMYR(deal.fee)}
                              </div>
                              <div className="mt-0.5 text-[11px] text-onyx/55">
                                {deal.probability}% Prob.
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* CLIENTS TAB (FILTERABLE FOR FOLLOW-UPS DUE / PENDING DOCS / ARCHIVED + CSV IMPORT + 1-TAP CONTACT) */}
          {activeTab === "clients" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 hairline-b">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: `All Active (${activeNonArchivedDeals.length})` },
                      { id: "follow-ups", label: `Follow-Ups Due (${dealsWithDueFollowUps.length})` },
                      { id: "pending-docs", label: `Pending Docs (${dealsWithPendingDocs.length})` },
                      { id: "archived", label: `Archived (${archivedDeals.length})` },
                    ] as { id: ClientFocusFilter; label: string }[]
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => navigateToTab("clients", { clientFilter: pill.id })}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 micro-label text-[9px] hairline-border transition ${
                        clientFilter === pill.id
                          ? "bg-mahogany text-[#E8DED2]"
                          : "bg-bone text-onyx/75 hover:text-oxblood"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-alabaster px-3.5 py-2 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import CSV
                  </button>
                </div>
              </div>

              {filteredClientCards.length === 0 ? (
                <div className="rounded-xl bg-alabaster/90 p-8 text-center text-xs text-onyx/60 hairline-border">
                  No clients match this filter right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredClientCards.map((d) => {
                    const waHref = toWhatsAppHref(d.clientPhone);
                    const telHref = toTelHref(d.clientPhone);
                    const mailHref = toMailtoHref(d.clientEmail);
                    return (
                      <article
                        key={d.id}
                        className="flex flex-col justify-between space-y-4 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border transition hover:border-oxblood/60"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDealId(d.id)}
                              className="cursor-pointer text-left"
                            >
                              <span className="micro-label text-[8px] text-oxblood">
                                {d.buyerOrigin} • {d.shortRef}
                              </span>
                              <h3 className="mt-1 font-serif text-2xl text-onyx hover:text-oxblood">
                                {d.buyer}
                              </h3>
                            </button>
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-mahogany px-3 py-1 micro-label text-[8px] text-[#E8DED2]">
                              {d.stage}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {d.followUpUrgency === "overdue" && (
                              <span className="rounded-full bg-oxblood px-2.5 py-0.5 micro-label text-[8px] text-[#E8DED2]">
                                Overdue ({d.daysSinceContact}d quiet)
                              </span>
                            )}
                            {d.followUpUrgency === "due_soon" && (
                              <span className="rounded-full bg-mahogany/15 px-2.5 py-0.5 micro-label text-[8px] text-mahogany">
                                Quiet ({d.daysSinceContact}d)
                              </span>
                            )}
                            {d.pendingDocNames.map((doc) => (
                              <Link
                                key={doc}
                                href={`/dashboard/transactions/${d.id}#checklist`}
                                className="inline-flex items-center gap-1 rounded-full bg-oxblood/12 px-2.5 py-0.5 text-[11px] font-medium text-oxblood hover:underline"
                              >
                                <FileCheck2 className="h-3 w-3" />
                                Due: {doc}
                              </Link>
                            ))}
                          </div>

                          <p className="line-clamp-2 text-xs leading-relaxed text-onyx/70">
                            {d.preferences}
                          </p>
                        </div>

                        <div className="space-y-3 pt-3 text-xs hairline-t">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-onyx/65">
                              <strong className="font-medium text-onyx">{d.property}</strong> (
                              {d.enclave})
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums text-oxblood">
                              {formatMYR(d.price)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {waHref && (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-oxblood px-2.5 py-1.5 micro-label text-[8px] text-[#E8DED2] transition hover:bg-mahogany"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  WhatsApp
                                </a>
                              )}
                              {telHref && (
                                <a
                                  href={telHref}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-bone px-2.5 py-1.5 micro-label text-[8px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                                >
                                  <Phone className="h-3 w-3" />
                                  Call
                                </a>
                              )}
                              {mailHref && (
                                <a
                                  href={mailHref}
                                  aria-label={`Email ${d.buyer}`}
                                  className="inline-flex min-h-[34px] items-center rounded-lg bg-bone px-2 py-1.5 text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                                >
                                  <Mail className="h-3 w-3" />
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleLogNote(d.id)}
                                className="cursor-pointer micro-label text-[8px] text-onyx/65 hover:text-oxblood hover:underline"
                              >
                                Log Contact
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedDealId(d.id)}
                                className="cursor-pointer micro-label text-[8px] text-oxblood hover:underline"
                              >
                                Open Dossier →
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === "calendar" && (
            <section className="space-y-6">
              <CalendarView
                initialAppointments={appointments}
                deals={deals}
                onOpenDeal={(dealId) => setSelectedDealId(dealId)}
                onToast={showToast}
              />
            </section>
          )}

          {/* INCOMING REQUESTS TAB (FULL CONTACT VISIBILITY + POST-ACCEPT DOSSIER DRILL-DOWN) */}
          {activeTab === "requests" && (
            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 hairline-b">
                <span className="micro-label text-oxblood">Lead Inbox</span>
                <span className="micro-label text-[10px] text-oxblood">
                  {openRequestsCount} Pending Acceptance
                </span>
              </div>

              {filteredRequests.length === 0 ? (
                <div className="rounded-xl bg-alabaster/90 p-8 text-center text-xs text-onyx/60 hairline-border">
                  No incoming lead requests match right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredRequests.map((req) => {
                    const sla = req.status === "Assigned" ? formatSlaBadge(req.slaDeadline) : null;
                    const waHref = toWhatsAppHref(req.clientPhone);
                    const telHref = toTelHref(req.clientPhone);
                    const matchedDeal =
                      (req.acceptedDealId
                        ? deals.find((d) => d.id === req.acceptedDealId)
                        : deals.find((d) => d.requestId === req.id)) ?? null;

                    return (
                      <div
                        key={req.id}
                        className="flex flex-col justify-between gap-4 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="micro-label text-[8px] text-oxblood">
                                {req.source} • {req.receivedAt}
                              </span>
                              <h3 className="mt-1 font-serif text-2xl text-onyx">
                                {req.clientName}
                              </h3>
                              <p className="mt-0.5 text-xs font-medium text-onyx/80">
                                {req.property}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-1 micro-label text-[8px] ${
                                  req.status === "Assigned"
                                    ? "bg-oxblood text-[#E8DED2]"
                                    : "bg-emerald-900/12 text-emerald-900"
                                }`}
                              >
                                {req.status}
                              </span>
                              {sla && (
                                <span
                                  className={`micro-label text-[8px] ${
                                    sla.urgent ? "text-oxblood font-semibold" : "text-onyx/55"
                                  }`}
                                >
                                  {sla.label}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Contact & Enquiry Message */}
                          {(req.clientPhone || req.clientEmail || req.message) && (
                            <div className="space-y-1.5 rounded-lg bg-bone/55 p-3 text-xs hairline-border">
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-onyx/80">
                                {req.clientPhone && <span>Phone: {req.clientPhone}</span>}
                                {req.clientEmail && <span>Email: {req.clientEmail}</span>}
                              </div>
                              {req.message && (
                                <p className="italic text-onyx/65">&ldquo;{req.message}&rdquo;</p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs hairline-t">
                          <span className="tabular-nums text-onyx/70">Budget: {req.budget}</span>
                          {req.status === "Assigned" ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleDeclineRequest(req.id)}
                                className="min-h-[36px] cursor-pointer rounded-lg px-3 py-2 micro-label text-[9px] text-onyx/65 hairline-border transition hover:border-oxblood hover:text-oxblood"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAcceptRequest(req.id)}
                                className="min-h-[36px] cursor-pointer rounded-lg bg-oxblood px-3.5 py-2 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
                              >
                                Accept Lead →
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              {waHref && (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-bone px-2.5 py-1.5 micro-label text-[8px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  WhatsApp
                                </a>
                              )}
                              {telHref && !waHref && (
                                <a
                                  href={telHref}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-bone px-2.5 py-1.5 micro-label text-[8px] text-onyx hairline-border"
                                >
                                  <Phone className="h-3 w-3" />
                                  Call
                                </a>
                              )}
                              {matchedDeal ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedDealId(matchedDeal.id)}
                                  className="min-h-[34px] cursor-pointer rounded-lg bg-mahogany px-3 py-1.5 micro-label text-[8px] text-[#E8DED2] transition hover:bg-oxblood"
                                >
                                  Open Client Dossier →
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => navigateToTab("pipeline")}
                                  className="min-h-[34px] cursor-pointer rounded-lg bg-mahogany px-3 py-1.5 micro-label text-[8px] text-[#E8DED2] transition hover:bg-oxblood"
                                >
                                  View in Pipeline →
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === "calculator" && (
            <LoanCalculator
              properties={initialData.calculatorProperties}
              deals={deals}
              onCopySummary={() => showToast("Financing summary copied to clipboard.")}
              onSaveToClientNote={async (dealId, summaryText) => {
                await handleLogNote(dealId, summaryText);
              }}
            />
          )}

          {/* NOTIFICATIONS TAB (PERSISTED READ + CLICK DRILL-DOWN) */}
          {activeTab === "notifications" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 hairline-b">
                <span className="micro-label text-oxblood">Activity &amp; SLA Alerts</span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={handleEnableBrowserAlerts}
                    className="cursor-pointer rounded-full bg-bone px-3 py-1 micro-label text-[9px] text-onyx hairline-border transition hover:text-oxblood"
                  >
                    Enable Browser Alerts
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="cursor-pointer micro-label text-[10px] text-oxblood hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
              </div>

              {notifications.length === 0 ? (
                <div className="rounded-xl bg-alabaster/90 p-8 text-center text-xs text-onyx/60 hairline-border">
                  You&apos;re all caught up — no notifications yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className={`flex w-full cursor-pointer items-start justify-between gap-4 rounded-xl p-5 text-left shadow-editorial hairline-border transition hover:border-oxblood/55 ${
                        n.unread ? "bg-alabaster" : "bg-alabaster/60"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          {n.unread && <span className="h-2 w-2 rounded-full bg-oxblood" />}
                          <h3 className="font-serif text-xl text-onyx">{n.title}</h3>
                        </div>
                        <p className="mt-1 text-xs text-onyx/70">{n.detail}</p>
                        {(n.dealId || n.targetTab) && (
                          <span className="mt-2 inline-block micro-label text-[8px] text-oxblood">
                            {n.dealId ? "Open Client Dossier →" : "Open Lead Inbox →"}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 micro-label text-[9px] text-onyx/50">
                        {n.time}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PROFILE TAB (SINGLE CLEAN EDITABLE PROFILE VIEW) */}
          {activeTab === "profile" && (
            <section className="space-y-6">
              <AdvisorOnboardingForm
                profile={agentProfile}
                mode="profile"
                onSaved={() => showToast("Advisor profile updated.")}
              />
            </section>
          )}
        </div>

        {/* EDITORIAL FOOTER WITH HOUSUS MONOGRAM */}
        <footer className="mx-auto flex w-full max-w-[1680px] flex-col items-center justify-between gap-4 px-5 py-7 text-xs text-onyx/55 hairline-t sm:flex-row sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Image
              src={housusMonogram}
              alt="Housus monogram"
              width={40}
              height={44}
              unoptimized
              className="h-10 w-auto object-contain opacity-85"
            />
            <div>
              <span className="font-serif text-sm uppercase tracking-[0.2em] text-onyx">
                Housus Real Estate
              </span>
              <span className="block text-[10px] text-onyx/50">
                Curated Homes. Timeless Investments. • Kuala Lumpur, Malaysia
              </span>
            </div>
          </div>
          <div className="micro-label text-[9px] text-onyx/45">
            Confidential • Agent Advisory Portal
          </div>
        </footer>
      </div>

      {/* SLIDE-OVER DOSSIER DRAWER */}
      <DossierDrawer
        deal={selectedDeal}
        onClose={() => setSelectedDealId(null)}
        onAdvanceStage={handleAdvanceStage}
        onToggleArchive={handleToggleArchive}
        onLogNote={(dealId) => handleLogNote(dealId)}
        onGenerateSummary={(deal) =>
          showToast(`Client briefing for ${deal.buyer} copied to clipboard.`)
        }
      />

      {/* NEW LEAD MODAL */}
      <NewLeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateDeal}
      />

      {/* DIRECT PENDING DOCUMENTS CHECKLIST QUEUE MODAL */}
      <PendingDocsModal
        open={pendingDocsOpen}
        deals={deals}
        onClose={() => setPendingDocsOpen(false)}
        onOpenDeal={(dealId) => setSelectedDealId(dealId)}
        onVerifiedDoc={(dealId, docId) => {
          setDeals((prev) =>
            prev.map((d) => {
              if (d.id !== dealId) return d;
              const nextPending = (d.pendingDocs ?? []).filter((doc) => doc.id !== docId);
              return {
                ...d,
                pendingDocs: nextPending,
                pendingDocsCount: nextPending.length,
                pendingDocNames: nextPending.map((doc) => doc.name),
                verifiedDocsCount: d.verifiedDocsCount + 1,
              };
            }),
          );
        }}
        onToast={showToast}
      />

      {/* EDITORIAL TOAST */}
      <div
        className={`pointer-events-none fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-taupe/30 bg-mahogany px-5 py-4 text-[#E8DED2] shadow-2xl transition-all duration-300 ${
          toastMsg ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
        }`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-taupe" />
          <p className="text-xs leading-relaxed text-[#E8DED2]/95">{toastMsg}</p>
        </div>
      </div>
    </div>
  );
}

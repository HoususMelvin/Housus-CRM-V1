"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  GitBranch,
  Home,
  Inbox,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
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
import { CalendarView } from "@/components/dashboard/RedesignedCalendarView";
import { DossierDrawer } from "@/components/dashboard/DossierDrawer";
import { AdvisorOnboardingForm } from "@/components/dashboard/AdvisorOnboardingForm";
import { LoanCalculator } from "@/components/dashboard/LoanCalculator";
import { NewLeadModal } from "@/components/dashboard/NewLeadModal";
import { createClient } from "@/lib/supabase/client";
import { acceptRequest, declineRequest } from "@/lib/actions/requests";
import { addManualClient, addNote, advanceStage } from "@/lib/actions/transactions";
import { markAllNotificationsRead } from "@/lib/actions/notifications";

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString("en-MY")}`;
}

const STAGE_BADGE: Record<PipelineStage, string> = {
  "Docs Pending": "bg-oxblood text-[#E8DED2]",
  "In Progress": "bg-mahogany/15 text-mahogany border border-mahogany/30",
  "Client Selected": "bg-taupe/30 text-onyx",
  Applied: "bg-bone text-onyx/80 hairline-border",
  "New Request": "bg-bone text-onyx/75 hairline-border",
  Closed: "bg-emerald-900/10 text-emerald-900",
};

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
      return "Agent Profile";
  }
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
  const TAB_TITLES: Record<DashboardTab, string> = {
    overview: getTabTitle("overview", agentProfile.name.split(" ")[0]),
    pipeline: getTabTitle("pipeline", agentProfile.name.split(" ")[0]),
    clients: getTabTitle("clients", agentProfile.name.split(" ")[0]),
    calendar: getTabTitle("calendar", agentProfile.name.split(" ")[0]),
    calculator: getTabTitle("calculator", agentProfile.name.split(" ")[0]),
    requests: getTabTitle("requests", agentProfile.name.split(" ")[0]),
    notifications: getTabTitle("notifications", agentProfile.name.split(" ")[0]),
    profile: getTabTitle("profile", agentProfile.name.split(" ")[0]),
  };
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [deals, setDeals] = useState<DealRecord[]>(initialData.deals);
  const [stageFilter, setStageFilter] = useState<"All" | PipelineStage>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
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

  useEffect(() => {
    if (!notifOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setNotifOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3800);
  }

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((deal) => {
      const matchesStage = stageFilter === "All" || deal.stage === stageFilter;
      const matchesQuery =
        !q ||
        deal.property.toLowerCase().includes(q) ||
        deal.buyer.toLowerCase().includes(q) ||
        deal.enclave.toLowerCase().includes(q) ||
        deal.stage.toLowerCase().includes(q);
      return matchesStage && matchesQuery;
    });
  }, [deals, stageFilter, searchQuery]);

  const selectedDeal = useMemo(
    () => deals.find((d) => d.id === selectedDealId) ?? null,
    [deals, selectedDealId],
  );

  const openFollowUpsCount = followUps.filter((f) => !f.completed).length;
  const openRequestsCount = requests.filter((r) => r.status === "Assigned").length;
  const unreadNotificationsCount = notifications.filter((n) => n.unread).length;
  const pendingDocsCount = deals.filter((d) => d.stage === "Docs Pending").length;
  const activeTransactionsCount = deals.filter((d) => d.stage !== "Closed").length;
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
    showToast(`Deal advanced to "${nextStage}" for ${deal.property}.`);
    router.refresh();
  }

  async function handleLogNote(dealId: string) {
    const noteBody = `Follow-up logged by ${agentProfile.name} — client contacted.`;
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
              notes: [`Today: ${noteBody}`, ...d.notes],
            }
          : d,
      ),
    );
    showToast("Follow-up note saved to client dossier.");
    router.refresh();
  }

  async function handleCreateDeal(input: Omit<DealRecord, "id" | "fee" | "probability" | "notes"> & { notes?: string[] }) {
    const res = await addManualClient({
      name: input.buyer,
      interest: input.property,
      stage: input.stage,
      dealValue: input.price,
      note: input.notes?.[0],
    });
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    showToast(`New lead "${input.buyer}" saved to pipeline.`);
    router.refresh();
  }

  async function handleAcceptRequest(reqId: string) {
    const target = requests.find((r) => r.id === reqId);
    const res = await acceptRequest(reqId);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "Accepted" } : r)),
    );
    if (target) showToast(`Accepted lead from ${target.clientName}.`);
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

  async function handleMarkAllRead() {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast("All notifications marked as read.");
    router.refresh();
  }

  async function handleLogFollowUp(taskId: string) {
    const res = await addNote(taskId, "Follow-up logged from dashboard queue");
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setFollowUps((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: true } : t)),
    );
    showToast("Follow-up logged & last-contacted timestamp updated.");
    router.refresh();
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
    { id: "pipeline", label: "Pipeline", icon: GitBranch, badge: deals.length },
    { id: "clients", label: "Clients", icon: Users, badge: deals.length },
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

  return (
    <div className="paper-texture flex min-h-screen flex-col bg-bone text-onyx selection:bg-oxblood selection:text-[#E8DED2] lg:flex-row">
      {/* MOBILE HEADER */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-taupe/20 bg-mahogany px-5 py-3 text-[#E8DED2] lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src={logoBlownUp}
            alt="Housus Real Estate"
            width={44}
            height={44}
            className="h-11 w-11 object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Navigation"
          className="rounded-md border border-taupe/30 p-2 text-[#E8DED2] transition hover:bg-oxblood"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-onyx/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      {/* LEFT SIDEBAR (Rich Mahogany #2E0F10) */}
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
            <Image
              src={logoBlownUp}
              alt="Housus Real Estate"
              width={140}
              height={140}
              priority
              className="h-32 w-auto object-contain"
            />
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
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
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
                </button>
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
        {/* TOP EDITORIAL HEADER BAR */}
        <div className="sticky top-0 z-20 bg-bone/90 px-5 py-5 backdrop-blur-md hairline-b sm:px-8 lg:px-10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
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
                <div className="flex items-center gap-2.5">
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
              <div className="relative flex-1 sm:w-72 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-onyx/45"
                  aria-hidden
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search residences, deals, or clients..."
                  className="w-full rounded-lg bg-alabaster/85 py-2.5 pl-10 pr-4 text-xs text-onyx hairline-border placeholder:text-onyx/45 transition focus:border-oxblood focus:outline-none"
                />
              </div>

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
                          onClick={() => {
                            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                            showToast("All notifications marked as read.");
                          }}
                          className="cursor-pointer micro-label text-[8px] text-onyx/65 hover:text-oxblood hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-80 divide-y divide-taupe/25 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifications((prev) =>
                                prev.map((item) =>
                                  item.id === n.id ? { ...item, unread: false } : item,
                                ),
                              );
                            }}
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
                              <p className="text-xs font-medium leading-snug text-onyx">{n.title}</p>
                              <p className="mt-0.5 text-[11px] leading-snug text-onyx/65">
                                {n.detail}
                              </p>
                              <span className="mt-1 block micro-label text-[8px] text-onyx/45">
                                {n.time}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="bg-bone/50 px-4 py-2.5 text-right hairline-t">
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            setActiveTab("notifications");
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
                className="flex cursor-pointer items-center gap-2 rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[10px] tracking-[0.16em] text-[#E8DED2] shadow-sm transition hover:bg-mahogany"
              >
                <span className="text-sm font-light leading-none">+</span>
                <span>New Lead</span>
              </button>
            </div>
          </div>
        </div>

        {/* DYNAMIC VIEW CONTAINER */}
        <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-8 px-5 py-7 sm:px-8 lg:px-10">
          {activeTab === "overview" && (
            <section className="space-y-8">
              {/* 4 KPI METRIC CARDS */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {/* 1. New Leads */}
                <button
                  type="button"
                  onClick={() => setActiveTab("requests")}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/45"
                >
                  <div>
                    <span className="micro-label whitespace-nowrap text-onyx/60">New Leads</span>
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
                  onClick={() => setActiveTab("pipeline")}
                  className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] cursor-pointer rounded-xl bg-alabaster/90 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood/45"
                >
                  <div>
                    <span className="micro-label whitespace-nowrap text-onyx/60">
                      Active Transactions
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
                        {formatMYR(deals.reduce((s, d) => s + d.price, 0))}
                      </strong>{" "}
                      volume
                    </span>
                  </div>
                </button>

                {/* 3. Pending Docs */}
                <div className="grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/45">
                  <div>
                    <span className="micro-label whitespace-nowrap text-onyx/60">Pending Docs</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-medium tabular-nums text-onyx sm:text-5xl">
                      {pendingDocsCount}
                    </span>
                    <span className="text-xs text-onyx/55">Files Due</span>
                  </div>
                  <div className="mt-3 space-y-1.5 pt-3 hairline-t">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-taupe/25">
                      <div
                        className="h-full rounded-full bg-oxblood"
                        style={{ width: `${Math.min(100, pendingDocsCount * 35)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] tabular-nums text-onyx/60">
                      <span>Checklist Verification</span>
                      <span>{pendingDocsCount} Pending</span>
                    </div>
                  </div>
                </div>

                {/* 4. Follow-Ups Due */}
                <div className="grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/45">
                  <div>
                    <span className="micro-label whitespace-nowrap text-onyx/60">
                      Follow-Ups Due
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-medium tabular-nums text-onyx sm:text-5xl">
                      {openFollowUpsCount}
                    </span>
                    <span className="text-xs text-onyx/55">Priority Tasks</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between pt-3 text-xs text-onyx/65 hairline-t">
                    <span>Hot &amp; Warm Leads</span>
                    <span className="font-medium text-oxblood">Today</span>
                  </div>
                </div>
              </div>

              {/* PRIMARY 2/3 + 1/3 WORKSPACE */}
              <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-12">
                {/* LEFT COLUMN (8 cols) */}
                <div className="space-y-7 xl:col-span-8">
                  {/* ACTIVE DEAL PIPELINE TABLE */}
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
                        totalCount={deals.length}
                        layoutId="overview-stage-pill"
                        onSelect={setStageFilter}
                      />
                    </div>

                    <div className="overflow-x-auto">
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
                                  <div className="mt-1 micro-label text-[8px] text-onyx/55">
                                    {deal.enclave} • {deal.id}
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
                      <span>Select any row to open the client &amp; transaction dossier.</span>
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
                        onClick={() => setActiveTab("calendar")}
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
                                <Link
                                  href={`/properties/${item.slug}`}
                                  className="micro-label text-[9px] text-oxblood hover:underline"
                                >
                                  View Property →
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
                  {/* TODAY'S AGENDA (Dark Mahogany Card) */}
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
                        onClick={() => setActiveTab("calendar")}
                        className="cursor-pointer rounded-full bg-bone px-3 py-1.5 micro-label text-[9px] text-mahogany transition hover:bg-alabaster"
                      >
                        Calendar →
                      </button>
                    </div>

                    <div className="mt-5 space-y-3.5">
                      {agenda.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setAgenda((prev) =>
                              prev.map((a) =>
                                a.id === item.id ? { ...a, completed: !a.completed } : a,
                              ),
                            )
                          }
                          className="flex w-full cursor-pointer items-start gap-3.5 rounded-lg border border-taupe/15 bg-onyx/25 p-3 text-left transition hover:bg-onyx/40"
                        >
                          <div
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              item.completed
                                ? "border-taupe bg-taupe text-mahogany"
                                : "border-taupe/60"
                            }`}
                          >
                            {item.completed && <Check className="h-3 w-3" aria-hidden />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="micro-label text-[9px] tabular-nums text-taupe">
                              {item.time} • {item.type}
                            </div>
                            <p
                              className={`mt-0.5 text-xs font-medium leading-snug ${
                                item.completed ? "text-[#E8DED2]/50 line-through" : "text-[#E8DED2]"
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-taupe/80">{item.meta}</p>
                          </div>
                        </button>
                      ))}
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
                      <span className="rounded-full bg-oxblood/10 px-2.5 py-1 micro-label text-[9px] tabular-nums text-oxblood">
                        {openFollowUpsCount} Open
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      {followUps.length === 0 ? (
                        <p className="rounded-lg bg-bone/55 p-4 text-xs text-onyx/60 hairline-border">
                          All active leads are up to date.
                        </p>
                      ) : (
                        followUps.map((task) => {
                          const urgencyBadge =
                            task.urgency === "overdue"
                              ? "bg-oxblood/15 text-oxblood"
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
                                  className={`cursor-pointer text-left text-xs font-medium leading-snug hover:text-oxblood ${
                                    task.completed ? "text-onyx/45 line-through" : "text-onyx"
                                  }`}
                                >
                                  {task.title}
                                </button>
                                <p className="mt-0.5 text-[11px] text-onyx/60">
                                  {task.recommendedAction}
                                </p>
                                <div className="mt-1.5 flex items-center gap-2">
                                  <span className={`inline-block rounded-full px-2 py-0.5 micro-label text-[8px] ${urgencyBadge}`}>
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
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* ENCLAVE ACTIVITY */}
                  <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
                    <div className="pb-4 hairline-b">
                      <span className="micro-label text-[9px] text-oxblood">
                        Kuala Lumpur Prime
                      </span>
                      <h2 className="mt-0.5 font-serif text-xl text-onyx">Enclave Activity</h2>
                    </div>

                    <div className="mt-5 space-y-4">
                      {initialData.enclaveActivity.length === 0 ? (
                        <p className="text-xs text-onyx/60">No active deals by enclave yet.</p>
                      ) : (
                        (() => {
                          const maxVol = Math.max(1, ...initialData.enclaveActivity.map((r) => r.volume || r.active));
                          return initialData.enclaveActivity.map((row) => {
                            const metric = row.volume > 0 ? row.volume : row.active;
                            const pct = Math.max(12, Math.round((metric / maxVol) * 100));
                            return (
                              <div key={row.enclave}>
                                <div className="mb-1.5 flex justify-between text-xs">
                                  <span className="font-medium text-onyx">{row.enclave}</span>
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
                              </div>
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

          {activeTab === "pipeline" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 hairline-b">
                <span className="micro-label text-oxblood">All Stages</span>
                <StageFilterPills
                  stages={["All", ...PIPELINE_STAGES]}
                  active={stageFilter}
                  totalCount={deals.length}
                  layoutId="pipeline-stage-pill"
                  onSelect={setStageFilter}
                />
              </div>

              <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
                <div className="overflow-x-auto">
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
                              {deal.enclave} • {deal.id}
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
            </section>
          )}

          {activeTab === "clients" && (
            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 hairline-b">
                <span className="micro-label text-oxblood">Assigned Buyers &amp; Vendors</span>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="cursor-pointer rounded-lg bg-mahogany px-4 py-2 micro-label text-[10px] text-[#E8DED2] transition hover:bg-oxblood"
                >
                  + Add Client
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredDeals.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDealId(d.id)}
                    className="cursor-pointer space-y-4 rounded-xl bg-alabaster/95 p-6 text-left shadow-editorial hairline-border transition hover:border-oxblood"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="micro-label text-[8px] text-oxblood">
                          {d.buyerOrigin}
                        </span>
                        <h3 className="mt-1 font-serif text-2xl text-onyx">{d.buyer}</h3>
                      </div>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-mahogany px-3 py-1 micro-label text-[8px] text-[#E8DED2]">
                        {d.stage}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-onyx/70">{d.preferences}</p>
                    <div className="flex items-center justify-between pt-3 text-xs hairline-t">
                      <span className="text-onyx/60">
                        Property: <strong className="font-medium text-onyx">{d.enclave}</strong>
                      </span>
                      <span className="font-semibold tabular-nums text-oxblood">
                        {formatMYR(d.price)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeTab === "calendar" && (
            <section className="space-y-6">
              <CalendarView initialAppointments={appointments} />
            </section>
          )}

          {activeTab === "requests" && (
            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 hairline-b">
                <span className="micro-label text-oxblood">Lead Inbox</span>
                <span className="micro-label text-[10px] text-oxblood">
                  {openRequestsCount} Pending Acceptance
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="micro-label text-[8px] text-oxblood">
                          {req.source} • {req.receivedAt}
                        </span>
                        <h3 className="mt-1 font-serif text-2xl text-onyx">{req.clientName}</h3>
                        <p className="mt-1 text-xs text-onyx/70">{req.property}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 micro-label text-[8px] ${
                          req.status === "Assigned"
                            ? "bg-oxblood text-[#E8DED2]"
                            : "bg-taupe/30 text-onyx"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-3 text-xs hairline-t">
                      <span className="tabular-nums text-onyx/70">Budget: {req.budget}</span>
                      {req.status === "Assigned" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeclineRequest(req.id)}
                            className="cursor-pointer rounded-lg px-3 py-2 micro-label text-[9px] text-onyx/65 hairline-border transition hover:border-oxblood hover:text-oxblood"
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAcceptRequest(req.id)}
                            className="cursor-pointer rounded-lg bg-oxblood px-3.5 py-2 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
                          >
                            Accept Lead →
                          </button>
                        </div>
                      ) : (
                        <span className="micro-label text-[9px] text-onyx/50">Accepted</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "calculator" && (
            <LoanCalculator
              properties={initialData.calculatorProperties}
              onCopySummary={() => showToast("Financing summary copied to clipboard.")}
            />
          )}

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

              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start justify-between gap-4 rounded-xl p-5 shadow-editorial hairline-border ${
                      n.unread ? "bg-alabaster" : "bg-alabaster/60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        {n.unread && <span className="h-2 w-2 rounded-full bg-oxblood" />}
                        <h3 className="font-serif text-xl text-onyx">{n.title}</h3>
                      </div>
                      <p className="mt-1 text-xs text-onyx/70">{n.detail}</p>
                    </div>
                    <span className="shrink-0 micro-label text-[9px] text-onyx/50">{n.time}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "profile" && (
            <section className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-4 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
                  <div className="flex items-center gap-4">
                    {agentProfile.photoUrl ? (
                      <img
                        src={agentProfile.photoUrl}
                        alt={agentProfile.name}
                        className="h-14 w-14 rounded-full border border-taupe/40 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-taupe/40 bg-mahogany font-serif text-xl text-[#E8DED2]">
                        {agentProfile.initials}
                      </div>
                    )}
                    <div>
                      <h3 className="font-serif text-2xl text-onyx">{agentProfile.name}</h3>
                      <p className="text-xs text-onyx/65">{agentProfile.license}</p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-4 text-xs hairline-t">
                    <div className="flex justify-between">
                      <span className="text-onyx/60">Work Email</span>
                      <span className="font-medium text-onyx">{agentProfile.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-onyx/60">Phone</span>
                      <span className="font-medium text-onyx">{agentProfile.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-onyx/60">Role</span>
                      <span className="font-medium text-oxblood">{agentProfile.role}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
                  <span className="micro-label text-oxblood">Coverage Enclaves</span>
                  <div className="flex flex-wrap gap-2">
                    {agentProfile.focusAreas.length === 0 ? (
                      <span className="text-xs text-onyx/60">No coverage enclaves assigned yet.</span>
                    ) : (
                      agentProfile.focusAreas.map((area) => (
                        <span
                          key={area}
                          className="rounded-full bg-bone px-3 py-1.5 micro-label text-[9px] text-onyx hairline-border"
                        >
                          {area}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <AdvisorOnboardingForm
                profile={agentProfile}
                mode="profile"
                onSaved={() => showToast("Advisor profile updated.")}
              />
            </section>
          )}
        </div>

        {/* EDITORIAL FOOTER WITH HOUSUS MONOGRAM */}
        <footer className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 px-5 py-7 text-xs text-onyx/55 hairline-t sm:flex-row sm:px-8 lg:px-10">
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
        onLogNote={handleLogNote}
        onGenerateSummary={(deal) =>
          showToast(`Housus summary prepared for ${deal.buyer} (${deal.property}).`)
        }
      />

      {/* NEW LEAD MODAL */}
      <NewLeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateDeal}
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

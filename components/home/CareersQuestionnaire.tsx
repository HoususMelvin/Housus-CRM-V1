"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

type IncomeOption =
  | "RM 40,000–RM 99,000"
  | "RM 100,000–RM 199,000"
  | "RM 200,000–RM 299,000"
  | "RM 300,000–RM 499,000"
  | "RM 500,000+";
type QuestionId = "name" | "contact" | "income" | "team" | "country" | "state" | "terms";

// Housus only hires agents, so every applicant answers the same 7 questions.
const TOTAL_QUESTIONS = 7;

const INCOME_OPTIONS: IncomeOption[] = [
  "RM 40,000–RM 99,000",
  "RM 100,000–RM 199,000",
  "RM 200,000–RM 299,000",
  "RM 300,000–RM 499,000",
  "RM 500,000+",
];
const TEAM_SIZE_PRESETS = ["0", "1", "3", "5", "10", "25", "50"];
const LETTERS = ["A", "B", "C", "D", "E"];

const COUNTRIES = [
  "Malaysia",
  "Singapore",
  "United Kingdom",
  "Australia",
  "Hong Kong",
  "China",
  "United States",
  "Indonesia",
  "Other Country",
];

const MALAYSIA_STATES = [
  "Kuala Lumpur (WPKL)",
  "Selangor",
  "Penang",
  "Johor",
  "Melaka",
  "Perak",
  "Negeri Sembilan",
  "Pahang",
  "Sabah",
  "Sarawak",
  "Other State",
];

// Shared looks, so every question in the form is styled from one place.
const inputClass =
  "w-full border-b border-white/15 bg-transparent py-2.5 text-xl text-white outline-none [&>option]:text-white transition-colors placeholder:text-white/30 focus:border-taupe";
const labelClass = "block text-xs font-medium uppercase tracking-[0.18em] text-white/60";
const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-taupe px-6 text-[15px] font-medium text-ink transition-colors duration-200 hover:bg-taupe/80 disabled:cursor-not-allowed disabled:opacity-45";
const squareButton =
  "flex h-9 w-9 items-center justify-center rounded-md border border-white/15 bg-transparent text-white transition-colors hover:border-white disabled:cursor-not-allowed disabled:opacity-30";

function Question({ children }: { children: ReactNode }) {
  return <h3 className="text-3xl leading-tight text-white lg:text-[34px]">{children}</h3>;
}

// A list of lettered answers; the chosen one is outlined in bronze.
function Choices<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="space-y-2.5 pt-2">
      {options.map((label, i) => {
        const on = value === label;
        return (
          <button
            type="button"
            key={label}
            onClick={() => onChange(label)}
            aria-pressed={on}
            className={cn(
              "flex w-full items-center gap-4 rounded-md border px-4 py-3 text-left transition-colors duration-200",
              on ? "border-taupe bg-taupe/25" : "border-white/15 bg-transparent hover:border-white/40",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border text-xs font-medium",
                on ? "border-taupe bg-taupe text-ink" : "border-white/15 text-white/60",
              )}
            >
              {LETTERS[i]}
            </span>
            <span className="text-[15px] font-medium">{label}</span>
            {on && <Check className="ml-auto h-4 w-4 text-white" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

export function CareersQuestionnaire() {
  // Opens straight on question 1, no start button.
  const [currentId, setCurrentId] = useState<QuestionId>("name");
  const [history, setHistory] = useState<QuestionId[]>(["name"]);

  // Form responses
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phonePrefix, setPhonePrefix] = useState("+60");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [income, setIncome] = useState<IncomeOption>("RM 40,000–RM 99,000");
  const [teamSize, setTeamSize] = useState("0");
  const [teamSizeOpen, setTeamSizeOpen] = useState(false);
  const [country, setCountry] = useState("Malaysia");
  const [stateName, setStateName] = useState("Kuala Lumpur (WPKL)");
  const [optIn, setOptIn] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the first field whenever the question changes
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus({ preventScroll: true });
    }
  }, [currentId]);

  // The questions always come in the same order.
  const getNextId = (fromId: QuestionId): QuestionId => {
    switch (fromId) {
      case "name":
        return "contact";
      case "contact":
        return "income";
      case "income":
        return "team";
      case "team":
        return "country";
      case "country":
        return "state";
      case "state":
        return "terms";
      case "terms":
        return "terms";
    }
  };

  const handleNext = () => {
    setErrorMsg("");

    if (currentId === "name") {
      if (!firstName.trim()) {
        setErrorMsg("Please enter your first name.");
        return;
      }
      if (!lastName.trim()) {
        setErrorMsg("Please enter your last name.");
        return;
      }
    } else if (currentId === "contact") {
      if (!phoneNumber.trim()) {
        setErrorMsg("Please enter your phone number.");
        return;
      }
      if (!email.trim() || !email.includes("@")) {
        setErrorMsg("Please enter a valid email address.");
        return;
      }
    } else if (currentId === "country") {
      if (!country.trim()) {
        setErrorMsg("Please select or enter your country.");
        return;
      }
    } else if (currentId === "state") {
      if (!stateName.trim()) {
        setErrorMsg("Please select or enter your state.");
        return;
      }
    } else if (currentId === "team") {
      const count = Number(teamSize);
      if (!teamSize.trim() || !Number.isInteger(count) || count < 0) {
        setErrorMsg("Please enter a whole number for your team size.");
        return;
      }
    }

    const next = getNextId(currentId);
    if (next !== currentId) {
      setHistory((prev) => [...prev, next]);
      setCurrentId(next);
    }
  };

  const handleBack = () => {
    setErrorMsg("");
    if (history.length > 1) {
      const nextHistory = [...history];
      nextHistory.pop();
      const prev = nextHistory[nextHistory.length - 1];
      setHistory(nextHistory);
      setCurrentId(prev);
    }
  };

  const handleSubmit = async () => {
    if (!optIn) {
      setErrorMsg("Please tick the opt-in box before submitting.");
      return;
    }
    setErrorMsg("");
    setIsSubmitting(true);

    const fullPhone = `${phonePrefix} ${phoneNumber}`.trim();
    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: fullPhone,
      email: email.trim(),
      income,
      teamSize,
      country,
      state: stateName,
      optIn: true,
    };

    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setErrorMsg(errData?.error || "Unable to submit your application. Please try again.");
        return;
      }
      setIsSubmitted(true);
    } catch {
      setErrorMsg("Network error while submitting. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setPhoneNumber("");
    setEmail("");
    setIncome("RM 40,000–RM 99,000");
    setTeamSize("0");
    setTeamSizeOpen(false);
    setCountry("Malaysia");
    setStateName("Kuala Lumpur (WPKL)");
    setOptIn(false);
    setCurrentId("name");
    setHistory(["name"]);
    setIsSubmitted(false);
  };

  // Keyboard: Enter moves on, A/B/C/D picks an answer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSubmitted) return;
      const k = e.key.toLowerCase();
      const idx = LETTERS.map((l) => l.toLowerCase()).indexOf(k);
      if (e.key === "Enter") {
        if (currentId === "terms") {
          handleSubmit();
        } else {
          handleNext();
        }
      } else if (currentId === "income" && INCOME_OPTIONS[idx]) {
        setIncome(INCOME_OPTIONS[idx]);
      } else if (currentId === "terms" && k === "a") {
        setOptIn((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentId, isSubmitted, firstName, lastName, phoneNumber, email, income, teamSize, country, stateName, optIn, history]);

  // THANK-YOU SCREEN
  if (isSubmitted) {
    return (
      <div className="mt-10 rounded-lg border border-white/15 bg-surface/[0.03] p-7 sm:p-9">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">Application received</p>
        <h3 className="mt-3 text-3xl leading-tight text-white lg:text-[34px]">Thank you, {firstName}.</h3>
        <p className="mt-4 max-w-lg leading-relaxed text-white/60">
          Our founders read every application. If your profile fits, we will contact you on WhatsApp or by phone at{" "}
          <span className="font-medium text-white">
            {phonePrefix} {phoneNumber}
          </span>{" "}
          to arrange a first conversation.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
          <p className="text-sm text-white/60">
            {stateName}, {country}
          </p>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/60 transition-colors hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Submit another application
          </button>
        </div>
      </div>
    );
  }

  const step = Math.min(history.length, TOTAL_QUESTIONS);

  return (
    <div className="mt-10 rounded-lg border border-white/15 bg-surface/[0.03] p-7 sm:p-9">
      {/* Progress: question number and a thin bronze bar */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">Agent application</p>
        <p className="text-xs font-medium tabular-nums text-white/60">
          {step} / {TOTAL_QUESTIONS}
        </p>
      </div>
      <div className="mt-3 h-px w-full bg-surface/15">
        <div className="h-px bg-taupe transition-[width] duration-500" style={{ width: `${(step / TOTAL_QUESTIONS) * 100}%` }} />
      </div>

      <div className="mt-8">
        <div>
          {/* QUESTION 1: NAME */}
          {currentId === "name" && (
            <div className="space-y-7">
              <Question>What&apos;s your name?</Question>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>First name</label>
                  <input
                    ref={inputRef}
                    type="text"
                    required
                    placeholder="Jane"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Last name</label>
                  <input
                    type="text"
                    required
                    placeholder="Tan"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* QUESTION 2: CONTACT */}
          {currentId === "contact" && (
            <div className="space-y-7">
              <Question>How can we reach you?</Question>
              <div className="space-y-6">
                <div>
                  <label className={labelClass}>Phone number</label>
                  <div className="flex items-center gap-3 border-b border-white/15 transition-colors focus-within:border-white/70">
                    <div className="relative flex items-center">
                      <select
                        value={phonePrefix}
                        onChange={(e) => setPhonePrefix(e.target.value)}
                        aria-label="Country code"
                        className="cursor-pointer appearance-none bg-transparent py-2.5 pr-5 text-xl text-white outline-none [&>option]:text-white"
                      >
                        <option value="+60">+60</option>
                        <option value="+65">+65</option>
                        <option value="+44">+44</option>
                        <option value="+61">+61</option>
                        <option value="+1">+1</option>
                        <option value="+852">+852</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/60" aria-hidden />
                    </div>
                    <input
                      ref={inputRef}
                      type="tel"
                      required
                      placeholder="12-345 6789"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full bg-transparent py-2.5 text-xl text-white outline-none [&>option]:text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    required
                    placeholder="name@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* QUESTION 3: ANNUAL INCOME */}
          {currentId === "income" && (
            <div className="space-y-6">
              <Question>What is your annual income?</Question>
              <Choices options={INCOME_OPTIONS} value={income} onChange={setIncome} />
            </div>
          )}

          {/* QUESTION 4: TEAM SIZE */}
          {currentId === "team" && (
            <div className="space-y-6">
              <Question>How many people are in your team?</Question>
              <div className="relative">
                <label className={labelClass}>Team size</label>
                <div className="flex items-center border-b border-white/15 transition-colors focus-within:border-white/70">
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-transparent py-2.5 text-xl text-white outline-none placeholder:text-white/30"
                  />
                  <button
                    type="button"
                    onClick={() => setTeamSizeOpen((open) => !open)}
                    aria-label="Show team size options"
                    aria-expanded={teamSizeOpen}
                    className="flex h-10 w-10 shrink-0 items-center justify-center text-white/60"
                  >
                    <ChevronDown className={cn("h-5 w-5 transition-transform", teamSizeOpen && "rotate-180")} aria-hidden />
                  </button>
                </div>
                {teamSizeOpen && (
                  <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-md border border-white/15 bg-ink py-1 shadow-xl">
                    {TEAM_SIZE_PRESETS.map((size) => (
                      <button
                        type="button"
                        key={size}
                        onClick={() => {
                          setTeamSize(size);
                          setTeamSizeOpen(false);
                        }}
                        className={cn(
                          "block w-full px-4 py-2.5 text-left text-[15px] text-white hover:bg-taupe/20",
                          teamSize === size && "bg-taupe/25",
                        )}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* QUESTION 5: COUNTRY */}
          {currentId === "country" && (
            <div className="space-y-7">
              <Question>Which country do you work in?</Question>
              <div className="relative border-b border-white/15 transition-colors focus-within:border-white/70">
                <select
                  ref={inputRef as unknown as React.RefObject<HTMLSelectElement>}
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    setStateName(e.target.value === "Malaysia" ? "Kuala Lumpur (WPKL)" : "");
                  }}
                  className="w-full cursor-pointer appearance-none bg-transparent py-3 text-xl text-white outline-none [&>option]:text-white"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-1 top-4 h-5 w-5 text-white/60" aria-hidden />
              </div>
            </div>
          )}

          {/* QUESTION 6: STATE (a list for Malaysia, free text elsewhere) */}
          {currentId === "state" && (
            <div className="space-y-7">
              <Question>Which state or region do you work in?</Question>
              {country === "Malaysia" ? (
                <div className="relative border-b border-white/15 transition-colors focus-within:border-white/70">
                  <select
                    ref={inputRef as unknown as React.RefObject<HTMLSelectElement>}
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full cursor-pointer appearance-none bg-transparent py-3 text-xl text-white outline-none [&>option]:text-white"
                  >
                    {MALAYSIA_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1 top-4 h-5 w-5 text-white/60" aria-hidden />
                </div>
              ) : (
                <input
                  ref={inputRef}
                  type="text"
                  required
                  placeholder="e.g. London, California, New South Wales"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className={inputClass}
                />
              )}
            </div>
          )}

          {/* QUESTION 7: CONSENT */}
          {currentId === "terms" && (
            <div className="space-y-6">
              <Question>One last thing</Question>
              <div className="max-h-36 overflow-y-auto border-l-2 border-taupe/40 pl-4 text-sm leading-relaxed text-white/60">
                <p>
                  By ticking the box below and pressing Submit, I agree to be contacted by phone, WhatsApp and email by Housus Real
                  Estate and its founders about joining the agency.
                </p>
                <p className="mt-2">
                  I can opt out at any time. I have read and agree to the{" "}
                  <a href="/privacy" className="text-white underline underline-offset-2">
                    Privacy Policy (PDPA)
                  </a>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOptIn((prev) => !prev)}
                aria-pressed={optIn}
                className={cn(
                  "flex w-full items-center gap-4 rounded-md border px-4 py-3 text-left transition-colors duration-200",
                  optIn ? "border-taupe bg-taupe/25" : "border-white/15 bg-transparent hover:border-white/40",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border",
                    optIn ? "border-taupe bg-taupe text-ink" : "border-white/15",
                  )}
                >
                  {optIn && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
                </span>
                <span className="text-[15px] font-medium">I agree to be contacted</span>
              </button>
            </div>
          )}
        </div>

        {/* Error message, then the back/next arrows on the left and Continue on the right */}
        <div className="mt-8">
          {errorMsg && <p className="mb-3 text-sm text-red-400">{errorMsg}</p>}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button type="button" disabled={history.length <= 1} onClick={handleBack} aria-label="Previous question" className={squareButton}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" disabled={currentId === "terms"} onClick={handleNext} aria-label="Next question" className={squareButton}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {currentId !== "terms" ? (
              <button type="button" onClick={handleNext} className={primaryButton}>
                Continue <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : (
              <button type="button" disabled={isSubmitting || !optIn} onClick={handleSubmit} className={primaryButton}>
                {isSubmitting ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Submitting…
                  </>
                ) : (
                  "Submit application"
                )}
              </button>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

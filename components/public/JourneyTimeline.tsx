const STAGES = [
  { label: 'Consultation', description: 'We learn your goals, budget, and timeline.' },
  { label: 'MM2H Advisory', description: 'Guidance on residency and cross-border ownership, if relevant.' },
  { label: 'Renovation', description: 'Trusted contractors bring the space to your standard.' },
  { label: 'Property Management', description: 'Ongoing upkeep, tenant sourcing, and reporting.' },
  { label: 'Rental / Sale', description: 'We handle the exit — lease it out or list it for sale.' },
];

export function JourneyTimeline() {
  return (
    <div className="relative py-10">
      <svg viewBox="0 0 1000 40" className="absolute left-0 top-[38px] hidden h-10 w-full sm:block" preserveAspectRatio="none">
        <line x1="50" y1="20" x2="950" y2="20" stroke="#D9D7D2" strokeWidth={2} />
        <line
          x1="50" y1="20" x2="950" y2="20" stroke="#D8C6A6" strokeWidth={2}
          strokeDasharray={900} strokeDashoffset={900}
          style={{ animation: 'housusJourneyDraw 2.4s ease-out forwards' }}
        />
      </svg>
      <style>{`
        @keyframes housusJourneyDraw { to { stroke-dashoffset: 0; } }
        @keyframes housusJourneyPulse { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
      `}</style>
      <div className="relative grid grid-cols-1 gap-8 sm:grid-cols-5 sm:gap-4">
        {STAGES.map((stage, i) => (
          <div key={stage.label} className="flex flex-col items-center text-center">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full bg-navy font-serif text-sm text-ivory"
              style={{ animation: `housusJourneyPulse 0.5s ease-out ${i * 0.4}s backwards` }}
            >
              {i + 1}
            </div>
            <div className="mt-3 text-sm font-medium text-navy">{stage.label}</div>
            <p className="mt-1 max-w-[160px] text-xs leading-relaxed text-navy/60">{stage.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

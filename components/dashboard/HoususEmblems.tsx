export function MiniDoorEmblem({ className = "w-7 h-8 text-[#E8DED2]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 80" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M12 74V32C12 18.745 20.954 8 32 8C43.046 8 52 18.745 52 32V74H12Z" />
      <path d="M16 74V32C16 21.2 23.163 12.5 32 12.5C40.837 12.5 48 21.2 48 32V74" />
      <line x1="32" y1="30" x2="32" y2="74" />
      <line x1="16" y1="30" x2="48" y2="30" />
      <path d="M32 30L21 17M32 30L43 17M32 30V12.5" />
      <rect x="20" y="35" width="8" height="18" rx="1" />
      <rect x="36" y="35" width="8" height="18" rx="1" />
      <rect x="20" y="57" width="8" height="11" rx="1" />
      <rect x="36" y="57" width="8" height="11" rx="1" />
    </svg>
  );
}

export function ArchedDoorEmblem({ className = "w-16 h-20 text-[#E8DED2]/95" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 124" fill="none" stroke="currentColor" aria-hidden>
      <path d="M16 118V50C16 28.5 31.2 11 50 11C68.8 11 84 28.5 84 50V118" strokeWidth="1.4" />
      <path d="M21 118V50C21 31.5 34 16.5 50 16.5C66 16.5 79 31.5 79 50V118" strokeWidth="1" />
      <line x1="12" y1="118" x2="88" y2="118" strokeWidth="1.5" />
      <line x1="14" y1="48" x2="23" y2="48" strokeWidth="1.2" />
      <line x1="77" y1="48" x2="86" y2="48" strokeWidth="1.2" />
      <line x1="23" y1="48" x2="77" y2="48" strokeWidth="1.2" />
      <path d="M25 48C25 33.5 36.2 22 50 22C63.8 22 75 33.5 75 48" strokeWidth="1" />
      <line x1="50" y1="22" x2="50" y2="48" strokeWidth="0.9" />
      <line x1="50" y1="48" x2="32" y2="30" strokeWidth="0.8" />
      <line x1="50" y1="48" x2="68" y2="30" strokeWidth="0.8" />
      <line x1="50" y1="48" x2="26" y2="40" strokeWidth="0.8" />
      <line x1="50" y1="48" x2="74" y2="40" strokeWidth="0.8" />
      <path
        d="M41 48C41 43 45 41 48 44C49.5 45.5 50 48 50 48C50 48 50.5 45.5 52 44C55 41 59 43 59 48"
        strokeWidth="0.9"
      />
      <rect x="24" y="51" width="25" height="67" strokeWidth="1.1" />
      <rect x="51" y="51" width="25" height="67" strokeWidth="1.1" />
      <rect x="28" y="55" width="17" height="34" strokeWidth="0.9" />
      <rect x="55" y="55" width="17" height="34" strokeWidth="0.9" />
      <path
        d="M36.5 58V86M31 64C34 61 39 61 42 64M31 72C34 69 39 69 42 72M31 80C34 77 39 77 42 80"
        strokeWidth="0.75"
        strokeOpacity="0.85"
      />
      <path
        d="M63.5 58V86M58 64C61 61 66 61 69 64M58 72C61 69 66 69 69 72M58 80C61 77 66 77 69 80"
        strokeWidth="0.75"
        strokeOpacity="0.85"
      />
      <circle cx="47" cy="92" r="1.3" fill="currentColor" />
      <circle cx="53" cy="92" r="1.3" fill="currentColor" />
      <rect x="28" y="95" width="17" height="18" strokeWidth="0.9" />
      <rect x="55" y="95" width="17" height="18" strokeWidth="0.9" />
    </svg>
  );
}

export function DebossedCrest({ className = "w-9 h-9 text-oxblood/75 debossed-crest" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M26 24C18 24 14 31 19 36C24 41 33 36 37 26L23 64C19 73 12 75 10 70C8 65 17 57 31 51L53 41C63 36 68 27 63 23C58 19 49 27 44 39L32 68" />
      <path d="M52 44C44 44 40 51 45 56C50 61 59 56 63 46L49 84C45 93 38 95 36 90C34 85 43 77 57 71L79 61C89 56 94 47 89 43C84 39 75 47 70 59L58 88" />
    </svg>
  );
}

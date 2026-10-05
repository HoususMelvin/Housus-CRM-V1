import Link from 'next/link';

type AgentSummary = {
  id: string;
  name: string;
  rating: number;
  coverage_areas: string[];
  specialties: string[];
  quote: string | null;
  blurb: string | null;
  photo_url: string | null;
};

export function AgentCard({ agent }: { agent: AgentSummary }) {
  const initials = agent.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
  return (
    <Link href={`/agents/${agent.id}`} className="relative rounded-lg bg-cream px-5 pb-7 pt-[104px] text-center">
      {agent.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={agent.photo_url}
          alt={agent.name}
          className="absolute left-1/2 top-[-70px] h-[140px] w-[140px] -translate-x-1/2 rounded-full border-4 border-ivory object-cover object-top"
        />
      ) : (
        <div className="absolute left-1/2 top-[-70px] flex h-[140px] w-[140px] -translate-x-1/2 items-center justify-center rounded-full border-4 border-ivory bg-navy font-serif text-3xl text-ivory">
          {initials}
        </div>
      )}
      <div className="font-serif text-base font-semibold text-navy">{agent.name}</div>
      <div className="mt-0.5 text-xs font-medium text-navy/70">{agent.specialties.join(', ')}</div>
      <div className="mx-auto my-3.5 h-0.5 w-10 bg-sand" />
      {agent.quote && <p className="mb-2.5 text-xs italic leading-relaxed text-navy/75">{agent.quote}</p>}
      {agent.blurb && <p className="mb-2.5 text-xs leading-relaxed text-navy/65">{agent.blurb}</p>}
      <div className="text-xs leading-relaxed text-navy/65">{agent.coverage_areas.join(' · ')}</div>
    </Link>
  );
}

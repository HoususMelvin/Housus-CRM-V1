import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
// PLACEHOLDER figures. Replace "TBC" with numbers the client confirms.
const stats = [
  { value: "TBC", label: "Developments represented" },
  { value: "TBC", label: "Homes sold" },
  { value: "TBC", label: "Years in KL property" },
  { value: "TBC", label: "Partner developers" },
];

export function InvestmentProof() {
  return (
    <section className="border-y border-line">
      <RevealGroup className="container-site grid grid-cols-2 gap-8 py-12 lg:grid-cols-4">
        {stats.map((s) => (
          <RevealItem key={s.label}>
            <p className="font-serif text-4xl">{s.value}</p>
            <p className="mt-1 text-sm text-muted">{s.label}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}

'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PIPELINE_STAGES, canAdvance } from '@/lib/pipeline';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { advanceStage } from '@/lib/actions/transactions';

type Card = { id: string; type: string; area: string; stage: string; lastContactedAt: string; isDead: boolean };

const LABELS: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };
const TEMP_DOT: Record<string, string> = { hot: 'bg-brick', warm: 'bg-sand', cold: 'bg-slate' };

export function PipelineBoard({ cards: initialCards }: { cards: Card[] }) {
  const [cards, setCards] = useState(initialCards);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const draggingStage = cards.find((c) => c.id === draggingId)?.stage ?? null;

  async function handleDrop(targetStage: string) {
    if (!draggingId || !draggingStage || !canAdvance(draggingStage, targetStage)) {
      setDraggingId(null);
      return;
    }
    setCards((prev) => prev.map((c) => (c.id === draggingId ? { ...c, stage: targetStage } : c)));
    setDraggingId(null);
    const result = await advanceStage(draggingId, targetStage);
    if (!result.ok) {
      setCards((prev) => prev.map((c) => (c.id === draggingId ? { ...c, stage: draggingStage } : c)));
    }
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {PIPELINE_STAGES.map((stage) => {
        const stageCards = cards.filter((c) => c.stage === stage);
        const isValidTarget = draggingStage !== null && canAdvance(draggingStage, stage);
        return (
          <div
            key={stage}
            onDragOver={(e) => { if (isValidTarget) e.preventDefault(); }}
            onDrop={() => handleDrop(stage)}
            className={`flex w-64 flex-shrink-0 flex-col gap-3 rounded-md bg-stone/20 p-3 ${isValidTarget ? 'ring-1 ring-sand' : ''}`}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-medium text-navy">{stage}</span>
              <span className="rounded-full bg-sand px-2 py-0.5 text-xs text-navy">{stageCards.length}</span>
            </div>
            {stageCards.length === 0 && (
              <div className="rounded-md border border-dashed border-stone p-4 text-center text-xs text-stone">No cards</div>
            )}
            {stageCards.map((card) => {
              const temp = getLeadTemperature(card.lastContactedAt, card.isDead);
              return (
                <div
                  key={card.id}
                  draggable
                  onDragStart={() => setDraggingId(card.id)}
                  onDragEnd={() => setDraggingId(null)}
                  className="cursor-grab rounded-md border border-stone bg-ivory p-3 active:cursor-grabbing"
                >
                  <Link href={`/dashboard/clients/${card.id}`} className="flex items-center gap-2 text-sm text-navy">
                    {temp && <span className={`h-2 w-2 flex-shrink-0 rounded-full ${TEMP_DOT[temp]}`} />}
                    <span>{LABELS[card.type] ?? card.type} · {card.area}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

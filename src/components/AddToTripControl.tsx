import React, { useState } from 'react';
import { CalendarPlus, Check, Plus } from 'lucide-react';
import { TripDay } from '../types';

interface AddToTripControlProps {
  placeId: string;
  assignedDays: TripDay[];
  onTogglePlaceInDay: (placeId: string, day: TripDay) => void;
  compact?: boolean;
}

const DAYS: { day: TripDay; label: string; short: string }[] = [
  { day: 1, label: 'Day 1 (Jan 1)', short: 'Day 1' },
  { day: 2, label: 'Day 2 (Jan 2)', short: 'Day 2' },
  { day: 3, label: 'Day 3 (Jan 3)', short: 'Day 3' },
];

export const AddToTripControl: React.FC<AddToTripControlProps> = ({
  placeId,
  assignedDays,
  onTogglePlaceInDay,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const isAdded = assignedDays.length > 0;

  return (
    <div
      className={compact ? 'relative inline-flex flex-col items-end' : 'w-full'}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg font-semibold transition ${
            compact ? 'px-2 py-1 text-[10px]' : 'px-3.5 py-2 text-xs'
          } ${
            isAdded
              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300/80 hover:bg-emerald-100/80'
              : 'bg-amber-50 text-amber-900 ring-1 ring-amber-300/80 hover:bg-amber-100/80'
          }`}
        >
          {isAdded ? (
            <>
              <Check className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
              {compact
                ? `In Trip (D${assignedDays.join(', D')})`
                : `In Custom Trip: Day ${assignedDays.join(', ')}`}
            </>
          ) : (
            <>
              {compact ? (
                <Plus className="h-3 w-3" />
              ) : (
                <CalendarPlus className="h-3.5 w-3.5" />
              )}
              + Add to Trip
            </>
          )}
        </button>

        {/* Inline day picker pills when open */}
        {open && (
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 shadow-xs">
            {DAYS.map((d) => {
              const active = assignedDays.includes(d.day);
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => onTogglePlaceInDay(placeId, d.day)}
                  title={
                    active
                      ? `Remove from ${d.label}`
                      : `Add to ${d.label} custom itinerary`
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    active
                      ? 'bg-[#0d6e7a] text-white'
                      : 'bg-[#faf7f2] text-slate-700 hover:bg-teal-50 hover:text-teal-900'
                  }`}
                >
                  {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  {compact ? d.short : d.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

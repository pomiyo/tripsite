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
  { day: 1, label: 'Day 1', short: 'D1' },
  { day: 2, label: 'Day 2', short: 'D2' },
  { day: 3, label: 'Day 3', short: 'D3' },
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
      className={compact ? 'relative inline-flex flex-col items-start' : 'w-full'}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-md font-medium transition ${
            compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          } ${
            isAdded
              ? 'bg-[#ECD06F]/65 text-[#000000] ring-1 ring-black/15 hover:bg-[#ECD06F]/85'
              : 'bg-black/6 text-[#000000] hover:bg-[#FF9398]/35'
          }`}
        >
          {isAdded ? (
            <>
              <Check className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
              {compact
                ? `Day ${assignedDays.join(', ')}`
                : `Saved to Day ${assignedDays.join(', ')}`}
            </>
          ) : (
            <>
              {compact ? (
                <Plus className="h-3 w-3" />
              ) : (
                <CalendarPlus className="h-3.5 w-3.5" />
              )}
              Add to Trip
            </>
          )}
        </button>

        {open && (
          <div className="flex items-center gap-1 rounded-lg border border-black/10 bg-white p-0.5 shadow-sm">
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
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                    active
                      ? 'bg-[#000000] text-[#ECD06F]'
                      : 'text-[#4A4A4A] hover:bg-[#ECD06F]/35 hover:text-[#000000]'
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

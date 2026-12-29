import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Check,
  Copy,
  Flame,
  HeartPulse,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Shield,
  Siren,
  Trash2,
  X,
} from 'lucide-react';
import {
  EMERGENCY_CONTACTS,
  EmergencyContact,
  EmergencyRegion,
  EmergencyServiceType,
} from '../data/emergency';

type RegionFilter = 'All' | EmergencyRegion | 'My Contacts';

const CUSTOM_EMERGENCY_KEY = 'bantayan2027_custom_emergency_contacts_v1';

const SERVICE_BADGE: Record<
  EmergencyServiceType,
  { icon: React.ComponentType<{ className?: string }>; cls: string }
> = {
  'Rescue / DRRMO': {
    icon: Siren,
    cls: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  },
  'Police (PNP)': {
    icon: Shield,
    cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  },
  'Medical / Hospital': {
    icon: HeartPulse,
    cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  'Coast Guard': {
    icon: Anchor,
    cls: 'bg-sky-50 text-sky-700 ring-sky-200/80',
  },
  'Fire (BFP)': {
    icon: Flame,
    cls: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  },
};

interface EmergencyContactsProps {
  compact?: boolean;
}

export const EmergencyContacts: React.FC<EmergencyContactsProps> = ({
  compact = false,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  // User-added contacts (e.g., Resort front desk, Boatman, Family contact)
  const [customContacts, setCustomContacts] = useState<EmergencyContact[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_EMERGENCY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newRegion, setNewRegion] = useState<EmergencyRegion>('Santa Fe LGU');

  useEffect(() => {
    try {
      localStorage.setItem(
        CUSTOM_EMERGENCY_KEY,
        JSON.stringify(customContacts)
      );
    } catch {}
  }, [customContacts]);

  const allContacts = useMemo(
    () => [...customContacts, ...EMERGENCY_CONTACTS],
    [customContacts]
  );

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allContacts.filter((c) => {
      if (regionFilter === 'My Contacts' && !c.isCustom) return false;
      if (
        regionFilter !== 'All' &&
        regionFilter !== 'My Contacts' &&
        c.region !== regionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.service.toLowerCase().includes(q) ||
        c.note.toLowerCase().includes(q) ||
        c.numbers.some((n) => n.display.toLowerCase().includes(q))
      );
    });
  }, [allContacts, regionFilter, query]);

  const copySingle = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  const copyAllDirectory = async () => {
    const lines = [
      'BANTAYAN ISLAND & CEBU — EMERGENCY HOTLINES',
      'National Emergency (Police / Fire / Medical): 911',
      '',
    ];
    const regions: EmergencyRegion[] = [
      'Santa Fe LGU',
      'Bantayan Town LGU',
      'Cebu & Hagnaya',
    ];
    regions.forEach((reg) => {
      lines.push(`=== ${reg.toUpperCase()} ===`);
      allContacts
        .filter((c) => c.region === reg)
        .forEach((c) => {
          lines.push(
            `• ${c.name}: ${c.numbers.map((n) => n.display).join(' / ')}`
          );
        });
      lines.push('');
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n').trim());
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2200);
    } catch {}
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedNum = newNumber.trim();
    const dialClean = trimmedNum.replace(/[^+\d]/g, '');
    if (!trimmedName || dialClean.length < 3) return;

    const item: EmergencyContact = {
      id: `custom-sos-${Date.now()}`,
      name: trimmedName,
      region: newRegion,
      service: 'Rescue / DRRMO',
      note: newNote.trim() || 'Saved custom trip emergency contact.',
      numbers: [{ display: trimmedNum, dial: dialClean, label: 'Saved' }],
      isCustom: true,
    };
    setCustomContacts((prev) => [item, ...prev]);
    setNewName('');
    setNewNumber('');
    setNewNote('');
    setShowAddForm(false);
  };

  const filterOptions: RegionFilter[] = [
    'All',
    'Santa Fe LGU',
    'Bantayan Town LGU',
    'Cebu & Hagnaya',
    ...(customContacts.length > 0 ? (['My Contacts'] as RegionFilter[]) : []),
  ];

  return (
    <section
      className={
        compact
          ? 'space-y-4'
          : 'bento-card rounded-3xl p-5 sm:p-6 space-y-4'
      }
    >
      {/* Top 911 Hero Strip */}
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-br from-rose-950 via-rose-900 to-slate-950 p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/25 text-rose-300 ring-1 ring-rose-400/40">
            <Siren className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
              Bantayan Island & Cebu LGU Directory
            </p>
            <h3 className="font-display text-lg font-bold text-white sm:text-xl">
              Local Government & Emergency Hotlines
            </h3>
            <p className="mt-0.5 text-[11px] text-rose-100/80">
              Tap any number to call immediately on mobile or copy for offline
              group chat backup.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:911"
            className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400 active:scale-95"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Call 911 (PH)
          </a>
          <button
            type="button"
            onClick={copyAllDirectory}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                Copied All!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-rose-200" />
                Copy All
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filter Pills + Search + Add Custom Contact */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 coastal-scroll">
          {filterOptions.map((reg) => {
            const active = regionFilter === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'bg-slate-950 text-cyan-300 shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {reg}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search police, hospital, PCG..."
              aria-label="Search emergency contacts"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5 text-sky-600" />
            Add
          </button>
        </div>
      </div>

      {/* Optional Add Custom Contact Form (Resort / Boatman / Family) */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustom}
          className="grid grid-cols-1 gap-2 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 sm:grid-cols-12"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Contact name (e.g., Resort Front Desk / Boatman)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-4"
            required
          />
          <input
            type="tel"
            value={newNumber}
            onChange={(e) => setNewNumber(e.target.value)}
            placeholder="Phone (e.g., 0917-xxx-xxxx)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-3"
            required
          />
          <select
            value={newRegion}
            onChange={(e) => setNewRegion(e.target.value as EmergencyRegion)}
            aria-label="Contact region"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-3"
          >
            <option value="Santa Fe LGU">Santa Fe LGU</option>
            <option value="Bantayan Town LGU">Bantayan Town LGU</option>
            <option value="Cebu & Hagnaya">Cebu & Hagnaya</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 sm:col-span-2"
          >
            Save
          </button>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Optional note (e.g., Day 2 Virgin Island bangka contact)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none sm:col-span-12"
          />
        </form>
      )}

      {/* Contacts Bento Grid */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
        }`}
      >
        {filteredContacts.map((contact) => {
          const badge = SERVICE_BADGE[contact.service];
          const ServiceIcon = badge.icon;

          return (
            <div
              key={contact.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/85 bg-slate-50/75 p-4 transition hover:border-sky-300 hover:bg-white"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${badge.cls}`}
                    >
                      <ServiceIcon className="h-3 w-3" />
                      {contact.service}
                    </span>
                    <span className="rounded-full bg-slate-200/75 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {contact.region}
                    </span>
                  </div>

                  {contact.isCustom && (
                    <button
                      type="button"
                      onClick={() =>
                        setCustomContacts((prev) =>
                          prev.filter((x) => x.id !== contact.id)
                        )
                      }
                      aria-label="Remove saved contact"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <h4 className="mt-2 font-display text-sm font-bold leading-snug text-slate-900">
                  {contact.name}
                </h4>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  {contact.note}
                </p>
              </div>

              {/* Actionable Phone Chips */}
              <div className="space-y-1.5 border-t border-slate-200/70 pt-2.5">
                {contact.numbers.map((num, idx) => {
                  const key = `${contact.id}-${idx}`;
                  const isCopied = copiedId === key;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-slate-200/80"
                    >
                      <a
                        href={`tel:${num.dial}`}
                        className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold tabular-nums text-slate-900 hover:text-sky-700"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                          <Phone className="h-3 w-3" />
                        </span>
                        <span className="truncate">{num.display}</span>
                        {num.label && (
                          <span className="hidden shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 sm:inline">
                            {num.label}
                          </span>
                        )}
                      </a>
                      <button
                        type="button"
                        onClick={() => copySingle(key, num.display)}
                        aria-label={`Copy ${num.display}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-slate-400">
        Note: Local LGU & Coast Guard mobile hotlines are cross-checked against
        public Bantayan / Cebu DRRMO, PNP, BFP, and PCG listings, though mobile
        SIMs can occasionally rotate. Always keep nationwide{' '}
        <strong className="text-slate-600">911</strong> as your immediate
        primary backup.
      </p>
    </section>
  );
};

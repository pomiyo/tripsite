import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EMERGENCY_CONTACTS,
  EmergencyContact,
  EmergencyRegion,
} from '../data/emergency';

type RegionFilter = 'All' | EmergencyRegion | 'My Contacts';

const CUSTOM_EMERGENCY_KEY = 'bantayan2027_custom_emergency_contacts_v1';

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
      'Madridejos LGU',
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
    'Madridejos LGU',
    'Cebu & Hagnaya',
    ...(customContacts.length > 0 ? (['My Contacts'] as RegionFilter[]) : []),
  ];

  return (
    <section
      className={
        compact
          ? 'space-y-4'
          : 'editorial-sheet rounded-2xl p-6 space-y-5'
      }
    >
      {/* Crisp Utilitarian 911 Masthead */}
      <div className="flex flex-col gap-3 border-b border-black/8 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-block rounded bg-[#FF9398]/35 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#000000]">
            Emergency Directory · Available Offline
          </p>
          <h3 className="font-editorial mt-1 text-3xl leading-tight text-[#000000]">
            Bantayan &amp; Cebu LGU Hotlines
          </h3>
          <p className="mt-0.5 text-xs text-[#4A4A4A]">
            Tap any number to dial immediately on mobile, or copy the full list.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:911"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2 text-xs font-semibold text-[#FF9398] ring-1 ring-[#FF9398]/60 transition hover:bg-[#FF9398] hover:text-[#000000]"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Call 911
          </a>
          <button
            type="button"
            onClick={copyAllDirectory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/12 bg-white px-3 py-2 text-xs font-medium text-[#111315] transition hover:bg-[#F7F6F2]"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#157F53]" />
                Copied All
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#5C616A]" />
                Copy All
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filter Tabs + Search + Add */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 coastal-scroll">
          {filterOptions.map((reg) => {
            const active = regionFilter === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#000000] text-[#ECD06F]'
                    : 'text-[#4A4A4A] hover:bg-[#ECD06F]/35 hover:text-[#000000]'
                }`}
              >
                {reg}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search police, hospital…"
              aria-label="Search emergency contacts"
              className="w-full rounded-lg border border-black/12 bg-[#FAF9F6] py-1.5 pl-8 pr-7 text-xs text-[#000000] placeholder:text-[#76736C] focus:border-[#000000] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8A8F98] hover:text-[#111315]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111315] hover:bg-[#F7F6F2]"
          >
            <Plus className="h-3.5 w-3.5 text-[#0D6E82]" />
            Add
          </button>
        </div>
      </div>

      {/* Add Custom Contact Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustom}
          className="grid grid-cols-1 gap-2 rounded-xl border border-black/10 bg-[#FAF9F6] p-3.5 sm:grid-cols-12"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name (e.g., Resort Desk / Boatman)"
            className="rounded-lg border border-black/12 bg-white px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:outline-none sm:col-span-4"
            required
          />
          <input
            type="tel"
            value={newNumber}
            onChange={(e) => setNewNumber(e.target.value)}
            placeholder="Phone (e.g., 0917-xxx-xxxx)"
            className="font-mono-num rounded-lg border border-black/12 bg-white px-3 py-2 text-xs text-[#111315] focus:border-[#0D6E82] focus:outline-none sm:col-span-3"
            required
          />
          <select
            value={newRegion}
            onChange={(e) => setNewRegion(e.target.value as EmergencyRegion)}
            aria-label="Contact region"
            className="rounded-lg border border-black/12 bg-white px-2.5 py-2 text-xs font-medium text-[#111315] focus:border-[#0D6E82] focus:outline-none sm:col-span-3"
          >
            <option value="Santa Fe LGU">Santa Fe LGU</option>
            <option value="Bantayan Town LGU">Bantayan Town LGU</option>
            <option value="Madridejos LGU">Madridejos LGU</option>
            <option value="Cebu & Hagnaya">Cebu & Hagnaya</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-[#111315] px-3 py-2 text-xs font-semibold text-white hover:bg-[#252A30] sm:col-span-2"
          >
            Save
          </button>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Optional note (e.g., Day 2 Virgin Island bangka contact)"
            className="rounded-lg border border-black/12 bg-white px-3 py-1.5 text-xs text-[#111315] focus:border-[#0D6E82] focus:outline-none sm:col-span-12"
          />
        </form>
      )}

      {/* Structured Architectural Directory Grid */}
      <div className="grid grid-cols-1 gap-x-6 divide-y divide-black/8 border-t border-black/8 md:grid-cols-2">
        {filteredContacts.map((contact) => (
          <div
            key={contact.id}
            className="flex flex-col justify-between gap-2.5 py-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#000000]">
                  {contact.service}
                  <span className="mx-1.5 text-black/20">·</span>
                  <span className="font-normal text-[#76736C]">
                    {contact.region}
                  </span>
                </span>
                {contact.isCustom && (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomContacts((prev) =>
                        prev.filter((x) => x.id !== contact.id)
                      )
                    }
                    aria-label="Remove saved contact"
                    className="text-[#8A8F98] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <h4 className="mt-1 text-sm font-semibold text-[#111315]">
                {contact.name}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5C616A]">
                {contact.note}
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              {contact.numbers.map((num, idx) => {
                const key = `${contact.id}-${idx}`;
                const isCopied = copiedId === key;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-3 py-1.5 ring-1 ring-black/6"
                  >
                    <a
                      href={`tel:${num.dial}`}
                      className="font-mono-num flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold text-[#111315] hover:text-[#0D6E82]"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#157F53]" />
                      <span className="truncate">{num.display}</span>
                      {num.label && (
                        <span className="hidden shrink-0 font-sans text-[10px] font-normal text-[#8A8F98] sm:inline">
                          ({num.label})
                        </span>
                      )}
                    </a>
                    <button
                      type="button"
                      onClick={() => copySingle(key, num.display)}
                      aria-label={`Copy ${num.display}`}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#5C616A] hover:text-[#111315]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[#157F53]" />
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
        ))}
      </div>

      <p className="border-t border-black/8 pt-3 text-[11px] leading-relaxed text-[#8A8F98]">
        Local LGU &amp; Coast Guard hotlines are cross-checked against public
        Bantayan / Cebu DRRMO, PNP, BFP, and PCG directories; mobile SIMs may
        occasionally rotate. Always keep nationwide{' '}
        <strong className="font-medium text-[#5C616A]">911</strong> as immediate
        primary backup.
      </p>
    </section>
  );
};

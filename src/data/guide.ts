export interface ChecklistItem {
  id: string;
  label: string;
  category: 'Essentials' | 'Beach & Island' | 'Health & Docs';
  note?: string;
}

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'cash',
    label: 'Enough cash in small bills (₱100s & ₱500s)',
    category: 'Essentials',
    note: 'Holiday ATM shortages in Santa Fe; MJ Square & trikes prefer cash',
  },
  {
    id: 'valid-ids',
    label: 'Valid IDs (Student / Senior / PWD for 20% bus & ferry discount)',
    category: 'Health & Docs',
    note: 'Required at Gatewalk Ceres counter & Hagnaya/Santa Fe ticket booths',
  },
  {
    id: 'dry-bag',
    label: 'Waterproof dry bag (10L–20L) & phone pouch',
    category: 'Beach & Island',
    note: 'Essential for the Day 2 Virgin Island bangka crossing',
  },
  {
    id: 'sunscreen',
    label: 'Reef-safe sunscreen, sunglasses & hat',
    category: 'Beach & Island',
    note: 'High UV on the open sandbars at Kota, Sugar & Virgin Island',
  },
  {
    id: 'repellent',
    label: 'Mosquito repellent (lotion or spray)',
    category: 'Health & Docs',
    note: 'Nov 2026 dengue advisory—important for Omagieca Mangrove & evenings',
  },
  {
    id: 'virgin-snacks',
    label: 'Drinking water & snacks for Virgin Island',
    category: 'Beach & Island',
    note: 'Buy in Santa Fe morning of Day 2; island prices are marked up',
  },
  {
    id: 'powerbank',
    label: 'Power bank & charging cables',
    category: 'Essentials',
    note: 'Long Day 1 transit + full Day 2 photo & map use',
  },
  {
    id: 'slippers',
    label: 'Aqua shoes / beach sandals & quick-dry towel',
    category: 'Beach & Island',
    note: 'Helpful for boat boarding and Sandira cove track',
  },
  {
    id: 'motion-meds',
    label: 'Basic meds / motion-sickness tablets & light windbreaker',
    category: 'Health & Docs',
    note: 'Breezy NE Amihan winds expected Saturday + cool AC bus ride',
  },
  {
    id: 'booking-verify',
    label: 'Screenshot of verified resort confirmation & official receipt',
    category: 'Essentials',
    note: 'Verify official resort pages—never send GCash to unverified FB accounts',
  },
];

export const DEFAULT_TRAVELERS = [
  'Traveler 1',
  'Traveler 2',
  'Traveler 3',
  'Traveler 4',
  'Traveler 5',
  'Traveler 6',
];

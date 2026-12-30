export type EmergencyRegion =
  | 'Santa Fe LGU'
  | 'Bantayan Town LGU'
  | 'Madridejos LGU'
  | 'Cebu & Hagnaya';

export type EmergencyServiceType =
  | 'Rescue / DRRMO'
  | 'Police (PNP)'
  | 'Medical / Hospital'
  | 'Coast Guard'
  | 'Fire (BFP)';

export interface EmergencyNumber {
  display: string;
  dial: string;
  label?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  region: EmergencyRegion;
  service: EmergencyServiceType;
  note: string;
  numbers: EmergencyNumber[];
  isCustom?: boolean;
}

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  // ======================== SANTA FE LGU (BANTAYAN ISLAND) ========================
  {
    id: 'sf-mdrrmo',
    name: 'Santa Fe MDRRMO / Rescue',
    region: 'Santa Fe LGU',
    service: 'Rescue / DRRMO',
    note: '24/7 municipal disaster, ambulance & emergency rescue dispatch in Santa Fe.',
    numbers: [
      { display: '0981-446-7661', dial: '09814467661', label: 'Mobile 1' },
      { display: '0927-447-5176', dial: '09274475176', label: 'Globe' },
      { display: '0942-464-7192', dial: '09424647192', label: 'Sun / Smart' },
    ],
  },
  {
    id: 'sf-pcg',
    name: 'Philippine Coast Guard (PCG) – Santa Fe / Bantayan',
    region: 'Santa Fe LGU',
    service: 'Coast Guard',
    note: 'Maritime rescue, island-hopping boat safety & gale/ferry cancellation status.',
    numbers: [
      { display: '0905-064-8467', dial: '09050648467', label: 'Santa Fe Stn' },
      { display: '0929-678-7932', dial: '09296787932', label: 'Sub-Station' },
    ],
  },
  {
    id: 'sf-pnp',
    name: 'Santa Fe Police Station (PNP)',
    region: 'Santa Fe LGU',
    service: 'Police (PNP)',
    note: 'Local police assistance, road incidents & tourist security in Santa Fe.',
    numbers: [
      { display: '0998-598-6377', dial: '09985986377', label: 'Hotline 1' },
      { display: '0955-158-8153', dial: '09551588153', label: 'Hotline 2' },
      { display: '(032) 438-9054', dial: '+63324389054', label: 'Landline' },
    ],
  },
  {
    id: 'sf-rhu',
    name: 'Santa Fe Rural Health Unit (RHU) / MHO',
    region: 'Santa Fe LGU',
    service: 'Medical / Hospital',
    note: 'Municipal clinic for first aid, minor injuries & outpatient consultation.',
    numbers: [
      { display: '0960-820-1827', dial: '09608201827', label: 'Mobile' },
      { display: '(032) 438-9067', dial: '+63324389067', label: 'Landline' },
    ],
  },
  {
    id: 'sf-bfp',
    name: 'Santa Fe Fire Station (BFP)',
    region: 'Santa Fe LGU',
    service: 'Fire (BFP)',
    note: 'Fire suppression and emergency rescue support in Santa Fe.',
    numbers: [
      { display: '0995-791-0021', dial: '09957910021', label: 'Mobile' },
      { display: '(032) 438-9210', dial: '+63324389210', label: 'Landline' },
    ],
  },

  // ======================== BANTAYAN TOWN LGU ========================
  {
    id: 'bty-hospital',
    name: 'Bantayan District Hospital (Ticad, Bantayan)',
    region: 'Bantayan Town LGU',
    service: 'Medical / Hospital',
    note: 'Main island hospital for ER, trauma stabilization & inpatient care (~20 min from Santa Fe).',
    numbers: [
      { display: '0939-751-6665', dial: '09397516665', label: 'Smart' },
      { display: '0917-843-9455', dial: '09178439455', label: 'Globe' },
      { display: '(032) 460-9330', dial: '+63324609330', label: 'Landline' },
    ],
  },
  {
    id: 'bty-mdrrmo',
    name: 'Bantayan Municipality MDRRMO',
    region: 'Bantayan Town LGU',
    service: 'Rescue / DRRMO',
    note: 'Municipal disaster response & ambulance dispatch covering Bantayan Town Center.',
    numbers: [
      { display: '0910-622-6622', dial: '09106226622', label: 'Smart' },
      { display: '0915-848-6678', dial: '09158486678', label: 'Globe' },
    ],
  },
  {
    id: 'bty-pnp',
    name: 'Bantayan Police Station (PNP)',
    region: 'Bantayan Town LGU',
    service: 'Police (PNP)',
    note: 'Municipal police station near Bantayan Town Plaza & Public Market.',
    numbers: [
      { display: '0998-598-6375', dial: '09985986375', label: 'Hotline 1' },
      { display: '0998-967-3835', dial: '09989673835', label: 'Hotline 2' },
    ],
  },
  {
    id: 'bty-bfp',
    name: 'Bantayan Fire Station (BFP)',
    region: 'Bantayan Town LGU',
    service: 'Fire (BFP)',
    note: 'Fire & rescue station serving Bantayan Poblacion and neighboring barangays.',
    numbers: [
      { display: '0922-404-8279', dial: '09224048279', label: 'Mobile' },
      { display: '(032) 425-2641', dial: '+63324252641', label: 'Landline' },
    ],
  },

  // ======================== MADRIDEJOS LGU (NORTH BANTAYAN) ========================
  {
    id: 'madridejos-mdrrmo',
    name: 'Madridejos MDRRMO / Municipal Rescue',
    region: 'Madridejos LGU',
    service: 'Rescue / DRRMO',
    note: '24/7 disaster, ambulance & emergency rescue dispatch covering Kota Park, Lawis & northern Bantayan.',
    numbers: [
      { display: '0969-316-2221', dial: '09693162221', label: 'Rescue 1' },
      { display: '0950-301-9841', dial: '09503019841', label: 'Rescue 2' },
      { display: '0916-647-3749', dial: '09166473749', label: 'Globe' },
    ],
  },
  {
    id: 'madridejos-rhu',
    name: 'Madridejos Rural Health Unit (RHU) / Health Center',
    region: 'Madridejos LGU',
    service: 'Medical / Hospital',
    note: 'J.D. Villacarlos St / Poblacion, Madridejos — outpatient first aid, minor injuries & animal bite center.',
    numbers: [
      { display: '(032) 422-7957', dial: '+63324227957', label: 'Landline' },
      { display: '0919-610-0058', dial: '09196100058', label: 'Mobile' },
      { display: '0956-274-8734', dial: '09562748734', label: 'Health Ctr' },
    ],
  },
  {
    id: 'madridejos-pnp-bfp',
    name: 'Madridejos Police (PNP) & Fire (BFP) Dispatch',
    region: 'Madridejos LGU',
    service: 'Police (PNP)',
    note: 'For urgent police or fire response in Madridejos / Kota Park, call 911 or coordinate via Madridejos MDRRMO.',
    numbers: [
      { display: '911', dial: '911', label: 'National Emergency' },
      { display: '0969-316-2221', dial: '09693162221', label: 'MDRRMO Relay' },
    ],
  },

  // ======================== CEBU PROVINCE, HAGNAYA & METRO CEBU ========================
  {
    id: 'cebu-pdrrmo',
    name: 'Cebu Provincial DRRMO (PDRRMO)',
    region: 'Cebu & Hagnaya',
    service: 'Rescue / DRRMO',
    note: 'Cebu Provincial Government operations center coordinating island & mainland emergencies.',
    numbers: [
      { display: '(032) 261-1621', dial: '+63322611621', label: 'Ops Center' },
      { display: '(032) 255-0046', dial: '+63322550046', label: 'Emergency' },
    ],
  },
  {
    id: 'hagnaya-pcg',
    name: 'Coast Guard Sub-Station Hagnaya (San Remigio)',
    region: 'Cebu & Hagnaya',
    service: 'Coast Guard',
    note: 'Check Hagnaya Port ferry departures, high-tide pauses & sea conditions before boarding.',
    numbers: [
      { display: '0929-678-7930', dial: '09296787930', label: 'Hagnaya Port' },
    ],
  },
  {
    id: 'cgdcv-hq',
    name: 'Coast Guard District Central Visayas (Cebu HQ)',
    region: 'Cebu & Hagnaya',
    service: 'Coast Guard',
    note: 'Regional PCG command center (Arellano Blvd, Cebu City) for gale warnings & maritime rescue.',
    numbers: [
      { display: '0929-686-4123', dial: '09296864123', label: 'Smart' },
      { display: '0915-822-8480', dial: '09158228480', label: 'Globe' },
      { display: '(032) 416-6208', dial: '+63324166208', label: 'Landline' },
    ],
  },
  {
    id: 'cebucity-cdrrmo',
    name: 'Cebu City CDRRMO / Command Center',
    region: 'Cebu & Hagnaya',
    service: 'Rescue / DRRMO',
    note: 'Cebu City LGU 24/7 emergency dispatch, medical ambulance & disaster hotline.',
    numbers: [
      { display: '0947-178-0000', dial: '09471780000', label: 'Smart' },
      { display: '0956-790-0377', dial: '09567900377', label: 'Globe' },
      { display: '0932-537-7770', dial: '09325377770', label: 'Sun' },
      { display: '(032) 262-9424', dial: '+63322629424', label: 'Landline' },
    ],
  },
  {
    id: 'mandaue-cdrrmo',
    name: 'Mandaue City CDRRMO (Gatewalk Terminal Area)',
    region: 'Cebu & Hagnaya',
    service: 'Rescue / DRRMO',
    note: 'Local Mandaue rescue covering Ayala Malls Gatewalk Terminal & northern departure corridor.',
    numbers: [
      { display: '0945-433-0054', dial: '09454330054', label: 'Globe' },
      { display: '0938-476-5461', dial: '09384765461', label: 'Smart' },
      { display: '(032) 383-1658', dial: '+63323831658', label: 'Command Ctr' },
    ],
  },
  {
    id: 'cebu-eruf-rc',
    name: 'ERUF & Philippine Red Cross – Cebu',
    region: 'Cebu & Hagnaya',
    service: 'Medical / Hospital',
    note: 'Metro Cebu paramedic ambulance (ERUF) and Red Cross blood/emergency response.',
    numbers: [
      { display: '166', dial: '166', label: 'ERUF Shortcode' },
      { display: '(032) 255-7287', dial: '+63322557287', label: 'ERUF Landline' },
      { display: '(032) 253-4611', dial: '+63322534611', label: 'Red Cross Cebu' },
    ],
  },
  {
    id: 'cebu-ccpo',
    name: 'Cebu City Police Office (CCPO)',
    region: 'Cebu & Hagnaya',
    service: 'Police (PNP)',
    note: 'Metro Cebu police assistance & emergency dispatch.',
    numbers: [
      { display: '166', dial: '166', label: 'Hotline' },
      { display: '(032) 233-8701', dial: '+63322338701', label: 'Landline' },
    ],
  },
];

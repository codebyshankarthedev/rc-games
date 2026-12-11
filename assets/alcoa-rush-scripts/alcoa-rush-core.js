/**
 * ALCOA+ Audit Rush — Core Inspection Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.AlcoaRushCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SAVE_KEY = 'rc_alcoa_rush_save_v1';
  const MAX_SHIELDS = 3;
  const CAPA_WINDOW = 3.2;
  const FREEZE_DURATION = 4.5;

  const PRINCIPLES = {
    ATTR: { key: 'ATTR', letter: 'A', name: 'Attributable', short: 'A · Attributable', color: '#0ea5e9', desc: 'Who performed the action & when?' },
    LEGI: { key: 'LEGI', letter: 'L', name: 'Legible', short: 'L · Legible', color: '#3b82f6', desc: 'Readable, clear, permanent entries' },
    CONT: { key: 'CONT', letter: 'C', name: 'Contemporaneous', short: 'C · Contemporaneous', color: '#8b5cf6', desc: 'Recorded live at the time of activity' },
    ORIG: { key: 'ORIG', letter: 'O', name: 'Original', short: 'O · Original', color: '#ec4899', desc: 'First capture or certified true copy' },
    ACCU: { key: 'ACCU', letter: 'A', name: 'Accurate', short: 'A · Accurate', color: '#10b981', desc: 'Reflects true observation & raw data' },
    COMP: { key: 'COMP', letter: '+', name: 'Complete', short: '+ · Complete', color: '#f59e0b', desc: 'All runs & failed repeats preserved' },
    CONS: { key: 'CONS', letter: '+', name: 'Consistent', short: '+ · Consistent', color: '#06b6d4', desc: 'Chronological sequence across logs' },
    ENDU: { key: 'ENDU', letter: '+', name: 'Enduring', short: '+ · Enduring', color: '#f97316', desc: 'Durable media that will not fade' },
    AVAI: { key: 'AVAI', letter: '+', name: 'Available', short: '+ · Available', color: '#14b8a6', desc: 'Retrievable across retention period' }
  };

  const ASSET_MANIFEST = {
    images: [
      'assets/alcoa-rush-assets/page-1/page-1-bg.svg',
      'assets/alcoa-rush-assets/page-1/emblem.svg',
      'assets/alcoa-rush-assets/page-2/principles-guide.svg',
      'assets/alcoa-rush-assets/page-2/violations-guide.svg',
      'assets/alcoa-rush-assets/page-2/swipe-guide.svg',
      'assets/alcoa-rush-assets/page-2/capa-guide.svg',
      'assets/alcoa-rush-assets/page-4/lab-bg.svg'
    ],
    audio: [
      'assets/alcoa-rush-assets/audio/menu-bgm.wav',
      'assets/alcoa-rush-assets/audio/game-bgm.wav',
      'assets/alcoa-rush-assets/audio/approve.wav',
      'assets/alcoa-rush-assets/audio/reject.wav',
      'assets/alcoa-rush-assets/audio/capa-tag.wav',
      'assets/alcoa-rush-assets/audio/alarm-483.wav',
      'assets/alcoa-rush-assets/audio/freeze.wav',
      'assets/alcoa-rush-assets/audio/scan.wav',
      'assets/alcoa-rush-assets/audio/clear.wav',
      'assets/alcoa-rush-assets/audio/gameover.wav'
    ]
  };

  const SHIFTS = [
    { id: 1, code: 'BAL-01', name: 'Weighing & Dispensing', recordCount: 8, beltSeconds: 7.5, tags: ['dispensing', 'common'], desc: 'Verify balance slips, signatures & live weigh-in timestamps.' },
    { id: 2, code: 'HPLC-04', name: 'HPLC Chromatography Lab', recordCount: 10, beltSeconds: 6.8, tags: ['hplc', 'common'], desc: 'Inspect peak integrations, logins & failed chromatogram trails.' },
    { id: 3, code: 'DISS-03', name: 'Dissolution & Wet Chem', recordCount: 10, beltSeconds: 6.2, tags: ['dissolution', 'common'], desc: 'Catch overwritten values, spec-fitting & unreadable entries.' },
    { id: 4, code: 'MFG-02', name: 'Granulation & Compression', recordCount: 12, beltSeconds: 5.6, tags: ['granulation', 'dispensing', 'common'], desc: 'Monitor shop-floor logs, thermal slips & contemporaneous entries.' },
    { id: 5, code: 'VAULT-09', name: 'Stability & QA Archive', recordCount: 12, beltSeconds: 5.1, tags: ['archive', 'hplc', 'common'], desc: 'Audit raw data retrieval, sequence consistency & durable copies.' },
    { id: 6, code: 'EXPORT-HQ', name: 'US-FDA / EU Audit Blitz', recordCount: 14, beltSeconds: 4.5, tags: ['dispensing', 'hplc', 'dissolution', 'granulation', 'archive', 'common'], desc: 'High-speed pre-approval inspection across all facility unit operations!' }
  ];

  // 36 Rich Inspectable Records covering all 8 listed common violations + all ALCOA+ principles + Compliant passes
  const RECORD_BANK = [
    // --- 1. RECORDING RESULT LATER FROM MEMORY (Contemporaneous) ---
    {
      id: 'R01',
      shiftTag: 'dispensing',
      unitOp: 'Dispensing Booth #02',
      docCode: 'BAL-204',
      title: 'API Tare Weight Log',
      visualCue: 'late_entry',
      isCompliant: false,
      principle: 'CONT',
      violationCategory: 'Recording the result later from memory',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Analyst: M. Reddy (Login: MREDDY)',
        timeInfo: 'Weighed: 09:10 AM  |  Logged: 04:40 PM ("from memory")',
        observation: 'Net API Weight: 250.4 mg (Target: 250.0 mg)',
        signStatus: 'Signed: M. Reddy  |  Date: Today'
      },
      capaReason: 'Data written hours later from memory violates Contemporaneous (C).'
    },
    {
      id: 'R02',
      shiftTag: 'granulation',
      unitOp: 'Fluid Bed Dryer #01',
      docCode: 'MFG-318',
      title: 'Inlet Temp & LOD Check',
      visualCue: 'late_entry',
      isCompliant: false,
      principle: 'CONT',
      violationCategory: 'Recording the result later from memory',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Operator: S. Kapoor (Login: SKAPOOR)',
        timeInfo: 'Dried: 11:00 AM  |  Entry Backfilled After Lunch',
        observation: 'LOD Moisture: 1.4% w/w (Limit ≤ 2.0%)',
        signStatus: 'Signed: S. Kapoor  |  Shift A'
      },
      capaReason: 'Backfilling IPC checks after lunch breaks Contemporaneous (C) recording.'
    },

    // --- 2. USING ANOTHER ANALYST'S LOGIN (Attributable) ---
    {
      id: 'R03',
      shiftTag: 'hplc',
      unitOp: 'HPLC Workstation #04',
      docCode: 'HPLC-812',
      title: 'Empower Run Sequence',
      visualCue: 'login_mismatch',
      isCompliant: false,
      principle: 'ATTR',
      violationCategory: "Using another analyst's login",
      highlightField: 'operator',
      fields: {
        operator: 'Sample Prep: K. Das  |  PC Login: R. Verma (Active!)',
        timeInfo: 'Injected: 10:24 AM Live',
        observation: 'SST %RSD: 0.42% (Spec ≤ 2.0%) — Original Peak File',
        signStatus: 'Logbook Signed: K. Das'
      },
      capaReason: "Operating chromatography under another analyst's login breaks Attributable (A)."
    },
    {
      id: 'R04',
      shiftTag: 'dissolution',
      unitOp: 'FTIR / UV Bench #02',
      docCode: 'UV-509',
      title: 'Dissolution Scan Terminal',
      visualCue: 'login_mismatch',
      isCompliant: false,
      principle: 'ATTR',
      violationCategory: "Using another analyst's login",
      highlightField: 'operator',
      fields: {
        operator: 'Performed By: P. Joshi  |  Shared Admin Account',
        timeInfo: 'Scanned Live: 02:18 PM',
        observation: 'Absorbance: 0.614 AU @ 272 nm',
        signStatus: 'Initialed: P. Joshi'
      },
      capaReason: 'Shared or borrowed system logins prevent tracing who performed the test (Attributable).'
    },

    // --- 3. OVERWRITING WITHOUT TRACEABILITY (Original) ---
    {
      id: 'R05',
      shiftTag: 'dissolution',
      unitOp: 'Wet Chemistry Lab',
      docCode: 'TITR-112',
      title: 'Karl Fischer Water Log',
      visualCue: 'overwrite',
      isCompliant: false,
      principle: 'ORIG',
      violationCategory: 'Overwriting without traceability',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: D. Menon (Own Login)',
        timeInfo: 'Recorded Live: 01:05 PM',
        observation: 'Result: [0.94% scratched/overwritten] -> 0.89% (No reason!)',
        signStatus: 'Signed: D. Menon  |  No Correction Initials'
      },
      capaReason: 'Overwriting original figures without single-line strike, reason & initials violates Original (O).'
    },
    {
      id: 'R06',
      shiftTag: 'granulation',
      unitOp: 'Compression Room #03',
      docCode: 'CMP-741',
      title: 'Tablet Hardness Check',
      visualCue: 'overwrite',
      isCompliant: false,
      principle: 'ORIG',
      violationCategory: 'Overwriting without traceability',
      highlightField: 'observation',
      fields: {
        operator: 'Tech: V. Kulkarni',
        timeInfo: 'Checked Live: 03:30 PM',
        observation: 'Hardness: Whiteout tape applied -> rewritten 11.2 kp',
        signStatus: 'Verified: V. Kulkarni'
      },
      capaReason: 'Using correction fluid / obscuring the original record destroys audit traceability (Original).'
    },

    // --- 4. DELETING FAILED CHROMATOGRAMS (Complete) ---
    {
      id: 'R07',
      shiftTag: 'hplc',
      unitOp: 'HPLC Lab #01',
      docCode: 'HPLC-903',
      title: 'Related Substances Impurity',
      visualCue: 'peak_deleted',
      isCompliant: false,
      principle: 'COMP',
      violationCategory: 'Deleting failed chromatograms',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: T. Rao (Own Login)',
        timeInfo: 'Inj #1–#4: 09:00–09:45 AM',
        observation: 'Audit Trail: Failed Inj #2 (OOS peak) DELETED before save',
        signStatus: 'Signed: T. Rao  |  Only Pass Reported'
      },
      capaReason: 'Deleting failed runs hides true data & violates Complete (+ Complete / Original).'
    },
    {
      id: 'R08',
      shiftTag: 'hplc',
      unitOp: 'GC Residual Solvents',
      docCode: 'GC-441',
      title: 'Methanol Limit Test',
      visualCue: 'peak_deleted',
      isCompliant: false,
      principle: 'COMP',
      violationCategory: 'Deleting failed chromatograms',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: N. Bose',
        timeInfo: 'Sequence Run: 01:15 PM',
        observation: 'Test Injection #1 purged from folder; "Trial Run" omitted',
        signStatus: 'Signed: N. Bose'
      },
      capaReason: 'Treating failed/OOS injections as "trial runs" and purging them breaches Complete (+).'
    },

    // --- 5. MAKING ILLEGIBLE ENTRIES (Legible) ---
    {
      id: 'R09',
      shiftTag: 'dispensing',
      unitOp: 'Dispensing Bay #01',
      docCode: 'BMR-109',
      title: 'Excipient Batch Weight',
      visualCue: 'smudge',
      isCompliant: false,
      principle: 'LEGI',
      violationCategory: 'Making illegible entries',
      highlightField: 'observation',
      fields: {
        operator: 'Operator: R. Singh',
        timeInfo: 'Logged Live: 08:50 AM',
        observation: 'Mass Recorded: "1█.█5 kg" (Heavy ink smudge unreadable)',
        signStatus: 'Signed: R. Singh'
      },
      capaReason: 'Unreadable numbers leave dose accuracy uncertain — violates Legible (L).'
    },
    {
      id: 'R10',
      shiftTag: 'dissolution',
      unitOp: 'Microbiology Media Prep',
      docCode: 'MIC-220',
      title: 'Autoclave Cycle Chart',
      visualCue: 'smudge',
      isCompliant: false,
      principle: 'LEGI',
      violationCategory: 'Making illegible entries',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: H. Khan',
        timeInfo: 'Cycle End: 11:40 AM',
        observation: 'Hold Temp: Scribbled faint pencil, unclear "121" or "127 °C"',
        signStatus: 'Signed: H. Khan'
      },
      capaReason: 'Ambiguous faint handwriting breaks Legible (L) permanence.'
    },

    // --- 6. CHANGING RESULT TO MEET SPECIFICATION (Accurate) ---
    {
      id: 'R11',
      shiftTag: 'dissolution',
      unitOp: 'Assay Titration Bench',
      docCode: 'ASSY-615',
      title: 'Finished Tablet Potency',
      visualCue: 'overwrite',
      isCompliant: false,
      principle: 'ACCU',
      violationCategory: 'Changing result to meet specification',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: A. Pillai',
        timeInfo: 'Calculated: 03:12 PM',
        observation: 'Actual: 88.2% (FAIL) -> Adjusted factor manually to 90.4% (PASS)',
        signStatus: 'Signed: A. Pillai'
      },
      capaReason: 'Falsifying or nudging factors to meet spec violates Accurate (A).'
    },
    {
      id: 'R12',
      shiftTag: 'hplc',
      unitOp: 'HPLC Integration Desk',
      docCode: 'HPLC-778',
      title: 'Peak Area Integration',
      visualCue: 'peak_deleted',
      isCompliant: false,
      principle: 'ACCU',
      violationCategory: 'Changing result to meet specification',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: L. Fernandes',
        timeInfo: 'Integrated: 04:05 PM',
        observation: 'Impurity A: Baseline forced high so 0.14% drops to 0.09% (≤0.10%)',
        signStatus: 'Signed: L. Fernandes'
      },
      capaReason: 'Manual re-integration just to pass limits violates Accurate (A).'
    },

    // --- 7. MISSING DATE AND SIGNATURE (Attributable / Complete) ---
    {
      id: 'R13',
      shiftTag: 'dispensing',
      unitOp: 'Cleanroom Line Clearance',
      docCode: 'CLR-088',
      title: 'Pre-Batch Line Clearance',
      visualCue: 'blank_sign',
      isCompliant: false,
      principle: 'ATTR',
      violationCategory: 'Missing date and signature',
      highlightField: 'signStatus',
      fields: {
        operator: 'Inspector Login: Verified',
        timeInfo: 'Checklist Checked: 07:30 AM',
        observation: 'Equipment Clean & Label Verified: PASS',
        signStatus: 'Performed By: [BLANK]  |  Date: [MISSING]'
      },
      capaReason: 'Without signature and date, accountability is lost — violates Attributable (A).'
    },
    {
      id: 'R14',
      shiftTag: 'granulation',
      unitOp: 'Coating Pan #02',
      docCode: 'CTG-532',
      title: 'Weight Gain Release Sheet',
      visualCue: 'blank_sign',
      isCompliant: false,
      principle: 'ATTR',
      violationCategory: 'Missing date and signature',
      highlightField: 'signStatus',
      fields: {
        operator: 'Batch Area: Suite #02',
        timeInfo: 'Coating Complete: 05:10 PM',
        observation: 'Average Tablet Weight Gain: +3.1% (Spec 2.5–3.5%)',
        signStatus: 'QA Reviewer Sign: [UNSIGNED]  |  Date: [BLANK]'
      },
      capaReason: 'Unsigned & undated batch steps cannot be released (Attributable).'
    },

    // --- 8. INABILITY TO RETRIEVE RAW DATA (Available / Enduring) ---
    {
      id: 'R15',
      shiftTag: 'archive',
      unitOp: 'QC Server Archive',
      docCode: 'RAW-404',
      title: 'EU Export Stability Pull (6M)',
      visualCue: 'archive_404',
      isCompliant: false,
      principle: 'AVAI',
      violationCategory: 'Inability to retrieve raw data',
      highlightField: 'observation',
      fields: {
        operator: 'QA Archivist: S. Verma',
        timeInfo: 'Audit Request: Live Inspection',
        observation: 'Summary PDF present — Original Raw Electronic Data: NOT FOUND',
        signStatus: 'Backup Status: Corrupted / Missing USB'
      },
      capaReason: 'Raw electronic data must be retrievable throughout retention — violates Available (+).'
    },
    {
      id: 'R16',
      shiftTag: 'archive',
      unitOp: 'Balance Server Vault',
      docCode: 'ARC-911',
      title: 'Batch #B209 Audit Request',
      visualCue: 'archive_404',
      isCompliant: false,
      principle: 'AVAI',
      violationCategory: 'Inability to retrieve raw data',
      highlightField: 'observation',
      fields: {
        operator: 'IT/QC Query: Lot B209',
        timeInfo: 'Tested: Last Year',
        observation: 'Raw Audit Trail Deleted during PC format; cannot retrieve files',
        signStatus: 'PDF CoA Signed Only'
      },
      capaReason: 'Losing raw electronic files or audit trails fails Available (+).'
    },

    // --- ADDITIONAL "+" PRINCIPLES: CONSISTENT & ENDURING ---
    {
      id: 'R17',
      shiftTag: 'archive',
      unitOp: 'Chronological Audit Log',
      docCode: 'SEQ-307',
      title: 'Sample Prep vs HPLC Run',
      visualCue: 'timestamp_skew',
      isCompliant: false,
      principle: 'CONS',
      violationCategory: 'Inconsistent chronological timestamps',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Analyst: K. Mehta',
        timeInfo: 'HPLC Injected: 09:15 AM  |  Sample Prepared: 10:05 AM (!)',
        observation: 'Assay Result: 99.8% (Instrument clock backdated)',
        signStatus: 'Signed: K. Mehta'
      },
      capaReason: 'Testing before sample prep proves clock tampering — breaks Consistent (+).'
    },
    {
      id: 'R18',
      shiftTag: 'granulation',
      unitOp: 'Checkweigher Terminal #05',
      docCode: 'THM-619',
      title: 'Thermal Printout Slip',
      visualCue: 'thermal_fade',
      isCompliant: false,
      principle: 'ENDU',
      violationCategory: 'Non-enduring fading media',
      highlightField: 'observation',
      fields: {
        operator: 'Operator: P. Nair',
        timeInfo: 'Printed Live: 12:10 PM',
        observation: 'Uncopied thermal receipt stapled; numbers already fading faint',
        signStatus: 'Signed: P. Nair (No verified photocopy)'
      },
      capaReason: 'Thermal paper fades over time; store verified true copy for Enduring (+).'
    },
    {
      id: 'R19',
      shiftTag: 'dispensing',
      unitOp: 'Raw Material Store',
      docCode: 'SCR-102',
      title: 'Loose Sticky-Note Calculation',
      visualCue: 'thermal_fade',
      isCompliant: false,
      principle: 'ENDU',
      violationCategory: 'Unofficial scrap paper capture',
      highlightField: 'observation',
      fields: {
        operator: 'Operator: G. Nair',
        timeInfo: 'Weighed: 08:25 AM',
        observation: 'Potency adjustment factor written on loose sticky note (uncontrolled)',
        signStatus: 'Transcribed to BMR later'
      },
      capaReason: 'Recording GMP data on uncontrolled scrap notes fails Original & Enduring (+).'
    },
    {
      id: 'R20',
      shiftTag: 'common',
      unitOp: 'Stability Chamber #03',
      docCode: 'STB-214',
      title: 'Temp/RH Excursion Check',
      visualCue: 'timestamp_skew',
      isCompliant: false,
      principle: 'CONS',
      violationCategory: 'Inconsistent chronological logs',
      highlightField: 'timeInfo',
      fields: {
        operator: 'QA Officer: J. Sen',
        timeInfo: 'Reviewed Before Alarm Log: 08:00 AM review of 11:30 AM chart',
        observation: '25 °C / 60% RH Within Spec',
        signStatus: 'Signed: J. Sen'
      },
      capaReason: 'Reviewing a report before its generation timestamp violates Consistent (+).'
    },
    {
      id: 'R21',
      shiftTag: 'dissolution',
      unitOp: 'pH Meter Station #01',
      docCode: 'PH-155',
      title: 'Buffer pH Calibration',
      visualCue: 'late_entry',
      isCompliant: false,
      principle: 'CONT',
      violationCategory: 'Recording the result later from memory',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Analyst: S. Roy',
        timeInfo: 'Calibrated: 08:00 AM  |  Logged at 06:00 PM shift end',
        observation: 'Slope 99.2% (Pass)',
        signStatus: 'Signed: S. Roy'
      },
      capaReason: 'Delayed end-of-shift entry fails Contemporaneous (C) documentation.'
    },
    {
      id: 'R22',
      shiftTag: 'hplc',
      unitOp: 'HPLC Lab #02',
      docCode: 'HPLC-640',
      title: 'Content Uniformity Set',
      visualCue: 'login_mismatch',
      isCompliant: false,
      principle: 'ATTR',
      violationCategory: "Using another analyst's login",
      highlightField: 'operator',
      fields: {
        operator: 'Analyst: D. Paul  |  System Session: Logged in as QC_TRAINEE_01',
        timeInfo: 'Live Run: 03:40 PM',
        observation: '10 Units Tested — Mean 100.1%',
        signStatus: 'Signed: D. Paul'
      },
      capaReason: 'Generic/another user workstation session violates Attributable (A).'
    },
    {
      id: 'R23',
      shiftTag: 'common',
      unitOp: 'Packaging Inspection Line',
      docCode: 'PKG-409',
      title: 'AQL Defect Tally',
      visualCue: 'overwrite',
      isCompliant: false,
      principle: 'ACCU',
      violationCategory: 'Changing result to meet specification',
      highlightField: 'observation',
      fields: {
        operator: 'Inspector: B. Lal',
        timeInfo: 'Sampled Live: 02:55 PM',
        observation: 'Critical Defects: 2 found -> reduced to 0 to avoid Lot Rejection',
        signStatus: 'Signed: B. Lal'
      },
      capaReason: 'Altering defect counts to pass AQL violates Accurate (A).'
    },
    {
      id: 'R24',
      shiftTag: 'archive',
      unitOp: 'Stability Sample Tracker',
      docCode: 'ARC-721',
      title: 'Retain Sample Raw Trace',
      visualCue: 'blank_sign',
      isCompliant: false,
      principle: 'COMP',
      violationCategory: 'Missing date and signature',
      highlightField: 'signStatus',
      fields: {
        operator: 'Analyst: P. Bose',
        timeInfo: 'Tested: 11:20 AM',
        observation: 'Assay 98.7% — Attachment B (Calib curve) Missing from Packet',
        signStatus: 'Reviewer Sign: [MISSING] | Date: [BLANK]'
      },
      capaReason: 'Missing mandatory sign-off and raw attachment breaks Complete (+).'
    },

    // --- 12 CLEAN / COMPLIANT RECORDS (Must APPROVE!) ---
    {
      id: 'C01',
      shiftTag: 'dispensing',
      unitOp: 'Dispensing Booth #01',
      docCode: 'BAL-511',
      title: 'Certified True Copy Balance Slip',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'signStatus',
      fields: {
        operator: 'Operator: A. Sharma (Own Login: ASHARMA)',
        timeInfo: 'Weighed & Logged Live: 09:04 AM',
        observation: 'Net Wt: 500.1 mg | Verified Copy stapled to thermal slip',
        signStatus: 'Signed: A. Sharma & QA Check | Dated Today'
      },
      capaReason: 'All ALCOA+ checks met: attributable, contemporaneous, enduring certified copy!'
    },
    {
      id: 'C02',
      shiftTag: 'hplc',
      unitOp: 'HPLC Workstation #04',
      docCode: 'HPLC-522',
      title: 'Batch Assay Sequence',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: K. Das (Login: KDAS)',
        timeInfo: 'Prep: 09:10 AM  |  Injected: 09:42 AM Live',
        observation: 'All 6 runs intact + SST Pass (Assay 99.6%) | Audit trail locked',
        signStatus: 'E-Signed: K. Das & Reviewer V. Rao'
      },
      capaReason: 'Clean Empower run: own login, chronological times, full peak set preserved.'
    },
    {
      id: 'C03',
      shiftTag: 'dissolution',
      unitOp: 'Wet Chemistry Lab',
      docCode: 'KF-302',
      title: 'Single-Line Error Correction',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: D. Menon (Own ID)',
        timeInfo: 'Recorded Live: 10:15 AM',
        observation: 'Typo [0.85%] single-line struck -> 0.58% ("Transposition, DM 10:15")',
        signStatus: 'Initialed & Dated by D. Menon + QA'
      },
      capaReason: 'Proper GMP correction! Single-line cross-out keeps original legible + reason + initials.'
    },
    {
      id: 'C04',
      shiftTag: 'granulation',
      unitOp: 'Fluid Bed Dryer #02',
      docCode: 'MFG-410',
      title: 'Live LOD Moisture Check',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Operator: S. Kapoor (ID: SKAPOOR)',
        timeInfo: 'Sampled: 11:30 AM  |  Recorded: 11:31 AM',
        observation: 'LOD: 1.6% w/w (Spec ≤ 2.0%) — Printout attached & sharp',
        signStatus: 'Signed: S. Kapoor  |  Date: Today'
      },
      capaReason: 'Legible, contemporaneous, signed & complete batch drying record.'
    },
    {
      id: 'C05',
      shiftTag: 'archive',
      unitOp: 'QC Archive Vault',
      docCode: 'ARC-800',
      title: '21 CFR Part 11 Backup Check',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Archivist: S. Verma (Own ID)',
        timeInfo: 'Retrieved in 12 sec during Audit',
        observation: 'Raw .cdf/.arw data + metadata + audit trail intact & readable',
        signStatus: 'E-Signed: S. Verma | Verified Today'
      },
      capaReason: 'Original electronic raw data is enduring, complete, and readily available.'
    },
    {
      id: 'C06',
      shiftTag: 'hplc',
      unitOp: 'HPLC Lab #03',
      docCode: 'HPLC-618',
      title: 'Documented OOS Investigation',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Analyst: T. Rao (Own Login)',
        timeInfo: 'Run Live: 01:20 PM',
        observation: 'Initial OOS peak retained in folder; OOS-2026-09 logged before re-test',
        signStatus: 'Co-signed: T. Rao & QA Head'
      },
      capaReason: 'Retaining failed runs & raising a formal OOS follows full ALCOA+ transparency!'
    },
    {
      id: 'C07',
      shiftTag: 'dispensing',
      unitOp: 'Balance Bay #04',
      docCode: 'BAL-733',
      title: 'Daily Balance Verification',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'signStatus',
      fields: {
        operator: 'Analyst: M. Reddy (Own Login)',
        timeInfo: 'Calibrated & Logged Live: 07:55 AM',
        observation: '100.00 g Std -> Reading: 100.00 g (Pass)',
        signStatus: 'Signed: M. Reddy  |  Date Verified'
      },
      capaReason: 'Clean calibration entry with clear ink, live timestamp & signature.'
    },
    {
      id: 'C08',
      shiftTag: 'dissolution',
      unitOp: 'Dissolution Apparatus #01',
      docCode: 'DISS-904',
      title: '30-Min Profile Sampling',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Analyst: P. Joshi (Own Login)',
        timeInfo: 'Start: 10:00 AM  |  30m Pull: 10:30 AM Logged Live',
        observation: 'All 6 vessels: 94%–97% released (Spec Q ≥ 80%)',
        signStatus: 'Signed: P. Joshi  |  Verified by QA'
      },
      capaReason: 'Accurate, consistent chronological timestamps & dual sign-off.'
    },
    {
      id: 'C09',
      shiftTag: 'granulation',
      unitOp: 'Tablet Press #04',
      docCode: 'CMP-819',
      title: 'Friability Test Log',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Tech: V. Kulkarni (Own ID)',
        timeInfo: 'Tested Live: 02:10 PM',
        observation: 'Weight Loss: 0.28% (Limit ≤ 1.0%) — Raw print & verified copy ok',
        signStatus: 'Signed: V. Kulkarni | Dated Today'
      },
      capaReason: 'Compliant in-process record ready for US/EU export dossier.'
    },
    {
      id: 'C10',
      shiftTag: 'common',
      unitOp: 'Label Vault #02',
      docCode: 'PKG-550',
      title: 'Packaging Yield Reconciliation',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'observation',
      fields: {
        operator: 'Supervisor: B. Lal (Own ID)',
        timeInfo: 'Logged at Line Close: 05:00 PM',
        observation: 'Issued 10,000 | Packed 9,920 + Rejects 80 = 100.0% Yield',
        signStatus: 'Signed: B. Lal & Line QA | Dated Today'
      },
      capaReason: 'Complete, accurate reconciliation with full accountability.'
    },
    {
      id: 'C11',
      shiftTag: 'archive',
      unitOp: 'Microbiology Incubator Log',
      docCode: 'MIC-312',
      title: '72-Hr Plate Count Read',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'timeInfo',
      fields: {
        operator: 'Microbiologist: H. Khan',
        timeInfo: 'Incubated 3d ago | Read Live Today 09:30 AM',
        observation: 'TAMC: < 10 CFU/g (Complies) — Stored in permanent archive',
        signStatus: 'Signed: H. Khan & Supervisor'
      },
      capaReason: 'Consistent 72h elapsed timeline & complete verified signature.'
    },
    {
      id: 'C12',
      shiftTag: 'common',
      unitOp: 'Export QA Release Desk',
      docCode: 'COA-999',
      title: 'EU/US Lot Release Certificate',
      visualCue: 'normal',
      isCompliant: true,
      principle: 'NONE',
      violationCategory: 'Compliant ALCOA+ Record',
      highlightField: 'signStatus',
      fields: {
        operator: 'QP / QA Head: Dr. R. Iyer (Own E-Sign)',
        timeInfo: 'Reviewed Live After All Tests Closed',
        observation: 'All BMR, HPLC, Dissolution & Raw Data Complete & Traceable',
        signStatus: 'E-Signed: R. Iyer | Ready for US/EU Ship'
      },
      capaReason: 'Gold-standard compliant export release dossier!'
    }
  ];

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildCapaOptions(correctKey, deterministic) {
    const keys = Object.keys(PRINCIPLES).filter((k) => k !== correctKey);
    const orderedDistractors = deterministic ? keys : shuffleArray(keys);
    const pick = [correctKey, orderedDistractors[0], orderedDistractors[1]];
    return deterministic ? pick : shuffleArray(pick);
  }

  function createShiftSession(options) {
    const opts = options || {};
    const endless = Boolean(opts.endless);
    const shiftId = endless ? 0 : (Number(opts.shiftId) || 1);
    const shift = SHIFTS.find((s) => s.id === shiftId) || SHIFTS[0];
    const targetCount = opts.count || (endless ? 36 : shift.recordCount);

    let matching = RECORD_BANK.filter((r) => endless || shift.tags.includes(r.shiftTag));
    if (matching.length < targetCount) {
      const extras = RECORD_BANK.filter((r) => !matching.includes(r));
      matching = matching.concat(opts.deterministic ? extras : shuffleArray(extras));
    }

    const orderedPool = opts.deterministic ? matching : shuffleArray(matching);
    const records = orderedPool.slice(0, targetCount).map((r, idx) => ({
      ...r,
      instanceIndex: idx,
      capaOptions: r.isCompliant ? [] : buildCapaOptions(r.principle, Boolean(opts.deterministic))
    }));

    return {
      shiftId,
      shiftCode: endless ? 'ENDLESS' : shift.code,
      shiftName: endless ? 'Endless EU/US Audit Blitz' : shift.name,
      endless,
      records,
      currentIndex: 0,
      beltDuration: endless ? 6.0 : shift.beltSeconds,
      beltElapsed: 0,
      phase: 'inspecting', // 'inspecting' | 'capa' | 'finished'
      capaTimeLeft: CAPA_WINDOW,
      freezeTimeLeft: 0,
      scanHighlighted: false,
      shields: MAX_SHIELDS,
      maxShields: MAX_SHIELDS,
      freezesLeft: 2,
      scansLeft: 2,
      powerCharge: 0, // 0..100, at 100 grants +1 Freeze or +1 Shield!
      score: 0,
      streak: 0,
      bestStreak: 0,
      approvedCleanCount: 0,
      violationsCaughtCount: 0,
      capaNailedCount: 0,
      mistakesCount: 0,
      history: [],
      status: 'playing' // 'playing' | 'won' | 'lost'
    };
  }

  function getCurrentRecord(state) {
    if (!state || state.currentIndex >= state.records.length) return null;
    return state.records[state.currentIndex];
  }

  function applyPowerReward(state, gain) {
    state.powerCharge += gain;
    let reward = null;
    if (state.powerCharge >= 100) {
      state.powerCharge -= 100;
      if (state.shields < state.maxShields) {
        state.shields += 1;
        reward = 'shield';
      } else {
        state.freezesLeft += 1;
        reward = 'freeze';
      }
    }
    return reward;
  }

  function finishOrContinue(state) {
    if (state.shields <= 0) {
      state.shields = 0;
      state.phase = 'finished';
      state.status = 'lost';
      return { finished: true, status: 'lost' };
    }
    state.currentIndex += 1;
    if (state.currentIndex >= state.records.length) {
      if (state.endless) {
        const extra = shuffleArray(RECORD_BANK).map((r, i) => ({
          ...r,
          instanceIndex: state.records.length + i,
          capaOptions: r.isCompliant ? [] : buildCapaOptions(r.principle, false)
        }));
        state.records = state.records.concat(extra);
        state.beltDuration = Math.max(3.6, state.beltDuration - 0.35);
      } else {
        state.phase = 'finished';
        state.status = 'won';
        return { finished: true, status: 'won' };
      }
    }
    state.beltElapsed = 0;
    state.phase = 'inspecting';
    state.capaTimeLeft = CAPA_WINDOW;
    state.freezeTimeLeft = 0;
    state.scanHighlighted = false;
    return { finished: false, currentIndex: state.currentIndex };
  }

  function inspectDecision(state, action) {
    if (!state || state.status !== 'playing' || state.phase !== 'inspecting') {
      return { valid: false };
    }
    const rec = getCurrentRecord(state);
    if (!rec) return { valid: false };

    const normalized = String(action || '').toLowerCase();
    if (normalized !== 'approve' && normalized !== 'quarantine') return { valid: false };

    const remainingFrac = Math.max(0, 1 - state.beltElapsed / state.beltDuration);
    const surgeMult = state.streak >= 5 ? 2 : 1;

    // Case A: Compliant record approved -> WIN points + streak
    if (rec.isCompliant && normalized === 'approve') {
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.approvedCleanCount += 1;
      const points = Math.round((100 + remainingFrac * 60 + Math.min(state.streak, 10) * 15) * surgeMult);
      state.score += points;
      const reward = applyPowerReward(state, 15);
      state.history.push({ id: rec.id, docCode: rec.docCode, title: rec.title, status: 'ok', note: 'Export Approved', points });
      return { valid: true, outcome: 'approved_clean', points, reward, surgeActive: state.streak >= 5 };
    }

    // Case B: Violated record quarantined -> Enter CAPA pinpoint bonus phase!
    if (!rec.isCompliant && normalized === 'quarantine') {
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.violationsCaughtCount += 1;
      const basePts = Math.round((120 + remainingFrac * 70 + Math.min(state.streak, 10) * 15) * surgeMult);
      state.score += basePts;
      state.phase = 'capa';
      state.capaTimeLeft = CAPA_WINDOW;
      return {
        valid: true,
        outcome: 'violation_caught',
        points: basePts,
        capaOptions: rec.capaOptions,
        expectedPrinciple: rec.principle,
        surgeActive: state.streak >= 5
      };
    }

    // Case C: Mistake! (Violation approved OR clean record falsely quarantined)
    state.shields = Math.max(0, state.shields - 1);
    state.streak = 0;
    state.mistakesCount += 1;
    const is483 = !rec.isCompliant && normalized === 'approve';
    const note = is483
      ? `FDA 483 BREACH: ${rec.violationCategory} shipped!`
      : 'False Alarm: Record met all ALCOA+ standards.';
    state.history.push({ id: rec.id, docCode: rec.docCode, title: rec.title, status: 'fail', note, points: 0 });
    return {
      valid: true,
      outcome: is483 ? 'fda_483' : 'false_alarm',
      shieldsLeft: state.shields,
      reason: rec.capaReason,
      note
    };
  }

  function submitCapaTag(state, principleKey) {
    if (!state || state.status !== 'playing' || state.phase !== 'capa') {
      return { valid: false };
    }
    const rec = getCurrentRecord(state);
    if (!rec) return { valid: false };

    const normalized = String(principleKey || '').toUpperCase();
    const isCorrect = normalized === rec.principle;
    const surgeMult = state.streak >= 5 ? 2 : 1;

    if (isCorrect) {
      state.capaNailedCount += 1;
      const bonus = 150 * surgeMult;
      state.score += bonus;
      const reward = applyPowerReward(state, 35);
      state.history.push({
        id: rec.id,
        docCode: rec.docCode,
        title: rec.title,
        status: 'capa',
        note: `CAPA Tag: ${PRINCIPLES[rec.principle].short}`,
        points: bonus
      });
      return { valid: true, nailed: true, bonus, expected: PRINCIPLES[rec.principle], reward, reason: rec.capaReason };
    }

    const reward = applyPowerReward(state, 10);
    state.history.push({
      id: rec.id,
      docCode: rec.docCode,
      title: rec.title,
      status: 'caught',
      note: `Caught (${PRINCIPLES[rec.principle].short})`,
      points: 0
    });
    return { valid: true, nailed: false, bonus: 0, expected: PRINCIPLES[rec.principle], reward, reason: rec.capaReason };
  }

  function tickBelt(state, dt) {
    if (!state || state.status !== 'playing') return { event: 'idle' };
    const delta = Math.max(0, dt || 0);

    if (state.phase === 'capa') {
      state.capaTimeLeft = Math.max(0, state.capaTimeLeft - delta);
      if (state.capaTimeLeft <= 0) {
        const rec = getCurrentRecord(state);
        state.history.push({
          id: rec ? rec.id : 'REC',
          docCode: rec ? rec.docCode : '',
          title: rec ? rec.title : '',
          status: 'caught',
          note: rec ? `Caught (${PRINCIPLES[rec.principle].short})` : 'Caught',
          points: 0
        });
        return { event: 'capa_timeout', expected: rec ? PRINCIPLES[rec.principle] : null, reason: rec ? rec.capaReason : '' };
      }
      return { event: 'capa_wait' };
    }

    if (state.phase !== 'inspecting') return { event: 'idle' };

    if (state.freezeTimeLeft > 0) {
      state.freezeTimeLeft = Math.max(0, state.freezeTimeLeft - delta);
      return { event: 'frozen', freezeTimeLeft: state.freezeTimeLeft };
    }

    state.beltElapsed += delta;
    if (state.beltElapsed >= state.beltDuration) {
      const rec = getCurrentRecord(state);
      if (rec && !rec.isCompliant) {
        // Slipped violation straight into US/EU Export Chute -> FDA 483 Breach!
        state.shields = Math.max(0, state.shields - 1);
        state.streak = 0;
        state.mistakesCount += 1;
        const note = `FDA 483 SLIP: ${rec.violationCategory} exited unchecked!`;
        state.history.push({ id: rec.id, docCode: rec.docCode, title: rec.title, status: 'fail', note, points: 0 });
        return { event: 'belt_breach', shieldsLeft: state.shields, reason: rec.capaReason, note };
      }
      // Clean record rolled cleanly through Export Gate on time!
      if (rec && rec.isCompliant) {
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        state.approvedCleanCount += 1;
        state.score += 60;
        state.history.push({ id: rec.id, docCode: rec.docCode, title: rec.title, status: 'ok', note: 'Auto-Cleared', points: 60 });
        return { event: 'belt_clean_pass', points: 60 };
      }
    }

    return { event: 'moving', progress: Math.min(1, state.beltElapsed / state.beltDuration) };
  }

  function activateFreeze(state) {
    if (!state || state.status !== 'playing' || state.phase !== 'inspecting' || state.freezesLeft <= 0 || state.freezeTimeLeft > 0) {
      return false;
    }
    state.freezesLeft -= 1;
    state.freezeTimeLeft = FREEZE_DURATION;
    return true;
  }

  function activateScan(state) {
    if (!state || state.status !== 'playing' || state.phase !== 'inspecting' || state.scansLeft <= 0 || state.scanHighlighted) {
      return false;
    }
    state.scansLeft -= 1;
    state.scanHighlighted = true;
    return true;
  }

  function calculateStars(state) {
    if (!state || state.status !== 'won') return 0;
    if (state.mistakesCount === 0) return 3;
    const total = state.records.length || 1;
    const acc = (total - state.mistakesCount) / total;
    if (acc >= 0.8) return 2;
    return 1;
  }

  function getDefaultSaveData() {
    return {
      unlockedShift: 1,
      starsByShift: {},
      bestScore: 0,
      endlessBestScore: 0,
      totalAuditCatches: 0,
      muted: false
    };
  }

  function isEndlessUnlocked(save) {
    if (!save) return false;
    if ((save.unlockedShift || 1) >= 4) return true;
    const totalStars = Object.values(save.starsByShift || {}).reduce((acc, v) => acc + (v || 0), 0);
    return totalStars >= 3;
  }

  function loadSaveData(storage) {
    const base = getDefaultSaveData();
    try {
      if (!storage || typeof storage.getItem !== 'function') return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        starsByShift: { ...(parsed.starsByShift || {}) }
      };
    } catch (e) {
      return base;
    }
  }

  function saveGameData(storage, data) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return false;
      storage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function recordShiftResult(save, state) {
    const cur = {
      ...getDefaultSaveData(),
      ...save,
      starsByShift: { ...(save && save.starsByShift ? save.starsByShift : {}) }
    };
    cur.totalAuditCatches += state.violationsCaughtCount || 0;
    cur.bestScore = Math.max(cur.bestScore || 0, state.score || 0);
    if (state.endless) {
      cur.endlessBestScore = Math.max(cur.endlessBestScore || 0, state.score || 0);
      return cur;
    }
    const stars = calculateStars(state);
    if (stars > 0) {
      const prev = cur.starsByShift[state.shiftId] || 0;
      cur.starsByShift[state.shiftId] = Math.max(prev, stars);
      if (state.shiftId >= (cur.unlockedShift || 1) && state.shiftId < SHIFTS.length) {
        cur.unlockedShift = state.shiftId + 1;
      }
    }
    return cur;
  }

  return {
    SAVE_KEY,
    MAX_SHIELDS,
    CAPA_WINDOW,
    FREEZE_DURATION,
    PRINCIPLES,
    ASSET_MANIFEST,
    SHIFTS,
    RECORD_BANK,
    createShiftSession,
    getCurrentRecord,
    inspectDecision,
    submitCapaTag,
    tickBelt,
    finishOrContinue,
    activateFreeze,
    activateScan,
    calculateStars,
    getDefaultSaveData,
    isEndlessUnlocked,
    loadSaveData,
    saveGameData,
    recordShiftResult
  };
});

/**
 * Batch Guardian: Diamond Standard — Coal-to-Diamond ALCOA+ Core Engine (Zero DOM dependencies)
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
  const MAX_CRACKS = 3;

  const CRYSTAL_STAGES = {
    0: { stage: 0, key: 'RAW_COAL', name: 'Raw Coal', minPurity: 0, color: '#475569' },
    1: { stage: 1, key: 'GRAPHITE', name: 'Compressed Graphite', minPurity: 35, color: '#94a3b8' },
    2: { stage: 2, key: 'PRISM', name: 'Cut Prism', minPurity: 70, color: '#38bdf8' },
    3: { stage: 3, key: 'DIAMOND', name: 'Export-Grade Diamond', minPurity: 100, color: '#e0f2fe' },
    SHATTERED: { stage: 'SHATTERED', key: 'BLACK_COAL_483', name: 'Cracked Slag · FDA 483', minPurity: -1, color: '#ef4444' }
  };

  const GEM_CARDS = {
    FLAWLESS_DIAMOND: { key: 'FLAWLESS_DIAMOND', title: 'Flawless Diamond', icon: '💎', stars: 3, grade: 'Export Grade · US-FDA & EU Clean' },
    CUT_PRISM: { key: 'CUT_PRISM', title: 'Cut Prism', icon: '🔷', stars: 2, grade: 'Annex 11 Compliant (Minor Inclusions)' },
    INDUSTRIAL_QUARTZ: { key: 'INDUSTRIAL_QUARTZ', title: 'Industrial Quartz', icon: '🔩', stars: 1, grade: 'Domestic Release Only' },
    BLACK_COAL_483: { key: 'BLACK_COAL_483', title: 'Black Coal 483', icon: '🪨', stars: 0, grade: 'Warning Letter · Batch Rejected' }
  };

  const PRINCIPLES = {
    ATTR: { key: 'ATTR', letter: 'A', name: 'Attributable', short: 'A · Attributable', color: '#0ea5e9', desc: 'Who performed the action & when?' },
    LEGI: { key: 'LEGI', letter: 'L', name: 'Legible', short: 'L · Legible', color: '#3b82f6', desc: 'Readable, permanent ink or system entry' },
    CONT: { key: 'CONT', letter: 'C', name: 'Contemporaneous', short: 'C · Contemporaneous', color: '#8b5cf6', desc: 'Recorded live (or true late entry with reason)' },
    ORIG: { key: 'ORIG', letter: 'O', name: 'Original', short: 'O · Original', color: '#ec4899', desc: 'First capture kept visible with traceability' },
    ACCU: { key: 'ACCU', letter: 'A', name: 'Accurate', short: 'A · Accurate', color: '#10b981', desc: 'True observation — zero spec-fitting' },
    COMP: { key: 'COMP', letter: '+', name: 'Complete', short: '+ · Complete', color: '#f59e0b', desc: 'All runs including failed/OOS injections retained' },
    CONS: { key: 'CONS', letter: '+', name: 'Consistent', short: '+ · Consistent', color: '#06b6d4', desc: 'Chronological timestamps aligned across systems' },
    ENDU: { key: 'ENDU', letter: '+', name: 'Enduring', short: '+ · Enduring', color: '#f97316', desc: 'Validated server media — never temporary local files' },
    AVAI: { key: 'AVAI', letter: '+', name: 'Available', short: '+ · Available', color: '#14b8a6', desc: 'Retrievable raw data & audit trails for audit' }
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
      'assets/alcoa-rush-assets/audio/crystal-chime.wav',
      'assets/alcoa-rush-assets/audio/beam-shoot.wav',
      'assets/alcoa-rush-assets/audio/coal-thud.wav',
      'assets/alcoa-rush-assets/audio/crystal-shatter.wav',
      'assets/alcoa-rush-assets/audio/xray-hum.wav',
      'assets/alcoa-rush-assets/audio/boss-alert.wav',
      'assets/alcoa-rush-assets/audio/diamond-clear.wav',
      'assets/alcoa-rush-assets/audio/gameover.wav'
    ]
  };

  // 3 Acts ("The Refinery") × 2 Shifts = 6 Campaign Shifts + Endless Audit Mode
  const REFINERY_SHIFTS = [
    {
      id: 1, act: 1, actTitle: 'Act I: The Pit (Raw Coal)', code: 'PIT-01',
      name: 'Domestic Paper Floor', timerSeconds: 50, count: 5,
      targetStage: 'Compressed Graphite', bossPressure: false, fdaWalk: false,
      desc: 'Clean up missing signatures, smudged entries & personal balance logins to forge Graphite.'
    },
    {
      id: 2, act: 1, actTitle: 'Act I: The Pit (Raw Coal)', code: 'PIT-02',
      name: 'Dispensing & Manual PCs', timerSeconds: 52, count: 6,
      targetStage: 'Compressed Graphite', bossPressure: false, fdaWalk: false,
      desc: 'Enforce single-line corrections, contemporaneous checks & eliminate shared logins.'
    },
    {
      id: 3, act: 2, actTitle: 'Act II: High Pressure (EU Annex 11)', code: 'EU-03',
      name: 'HPLC Chromatogram Suite', timerSeconds: 54, count: 6,
      targetStage: 'Cut Prism', bossPressure: true, fdaWalk: false,
      desc: 'Management demands rapid release. Reject OOS deletion & audit-trail shortcuts!'
    },
    {
      id: 4, act: 2, actTitle: 'Act II: High Pressure (EU Annex 11)', code: 'EU-04',
      name: 'Dissolution & Storage Vault', timerSeconds: 56, count: 7,
      targetStage: 'Cut Prism', bossPressure: true, fdaWalk: false,
      desc: 'Stop C:\\Temp local saves & spec-fitting under tight shipping deadlines.'
    },
    {
      id: 5, act: 3, actTitle: 'Act III: US FDA PAI (Diamond Standard)', code: 'PAI-05',
      name: 'Day-1 Walkthrough Audit', timerSeconds: 55, count: 7,
      targetStage: 'Export-Grade Diamond', bossPressure: true, fdaWalk: true,
      desc: 'FDA Inspector walks the floor! Past Coal shortcuts resurface as carbon flaws.'
    },
    {
      id: 6, act: 3, actTitle: 'Act III: US FDA PAI (Diamond Standard)', code: 'PAI-06',
      name: 'Final Export Certification', timerSeconds: 58, count: 8,
      targetStage: 'Export-Grade Diamond', bossPressure: true, fdaWalk: true,
      desc: 'Zero compromises allowed. X-Ray every station to lock in a Flawless Diamond Release!'
    }
  ];

  // Rich Workstations implementing all 5 Core Scenarios + all 8 Common Violations + Clean Audits
  const WORKSTATION_BANK = [
    // 1. ANALYST LOGGED IN AS COLLEAGUE (Attributable)
    {
      id: 'W01',
      actMin: 1,
      mode: 'dilemma',
      unitOp: 'HPLC Workstation #04',
      docCode: 'HPLC-04',
      title: 'Analyst Logged In as Colleague',
      principle: 'ATTR',
      violationTag: "Using another analyst's login",
      bossPopup: '🚚 Truck is idling at Gate 2! Finish this HPLC run NOW for +15s!',
      xrayZone: 'operator',
      xrayClean: false,
      xrayNote: 'CARBON INCLUSION: Sample Prep = K. Das, Active PC Session = R. Verma (Shared Login)!',
      fields: {
        operator: 'Sample: K. Das | PC Session: R. VERMA (Colleague)',
        timeInfo: 'Run Progress: 92% Complete',
        observation: 'Assay Peak Trace Ready — No System Crash',
        signStatus: 'Pending Electronic Sign-off'
      },
      coalChoice: {
        label: 'Let it slide (+15s Speed Bonus)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 15,
        purityDelta: -18,
        cracks: 1,
        inclusionId: 'shared_login_hplc',
        feedback: 'Crystal clouded with Attribution impurity! +15s gained, but risk saved for FDA PAI.'
      },
      diamondChoice: {
        label: 'Lock Terminal & Enforce Personal ID',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'biometric_lock',
        fixConfirmText: 'Terminal Locked · Personal Biometric Login Verified',
        purityDelta: 22,
        reward: 'biometric',
        feedback: 'Attributable Facet sharpened! Biometric Auto-Lock Booster unlocked!'
      }
    },

    // 2. OPERATOR FORGOT 10:00 AM pH CHECK (Contemporaneous)
    {
      id: 'W02',
      actMin: 1,
      mode: 'dilemma',
      unitOp: 'Granulation Wet Lab',
      docCode: 'BMR-102',
      title: 'Operator Forgot 10:00 AM pH Check',
      principle: 'CONT',
      violationTag: 'Recording the result later from memory',
      bossPopup: '📋 Batch Review starts in 2 mins — clean up this gap fast!',
      xrayZone: 'timeInfo',
      xrayClean: false,
      xrayNote: 'CARBON FLAW: CCTV shows operator entered lab at 13:45 — NOT 10:00 AM!',
      fields: {
        operator: 'Operator: S. Kapoor (Own Login)',
        timeInfo: 'Scheduled Check: 10:00 AM | Actual Time Now: 13:45 PM',
        observation: 'pH Measured at 13:45 = 6.84 (Target 6.5–7.0)',
        signStatus: '10:00 AM Slot Currently Blank'
      },
      coalChoice: {
        label: 'Backdate "10:00 AM" Quietly (+12s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 12,
        purityDelta: -20,
        cracks: 1,
        inclusionId: 'backdated_ph_log',
        feedback: 'CCTV clock mismatch cracks the crystal! Backdating breaks Contemporaneous (C).'
      },
      diamondChoice: {
        label: 'Record True Late Entry (13:45 + Reason)',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'true_late_entry',
        fixConfirmText: 'True Late Entry 13:45 Logged + Delay Reason + Countersign',
        purityDelta: 22,
        reward: null,
        feedback: 'Contemporaneous Facet illuminated! Honest delayed timestamp protects export integrity.'
      }
    },

    // 3. OOS CHROMATOGRAM APPEARS (Complete & Original)
    {
      id: 'W03',
      actMin: 2,
      mode: 'dilemma',
      unitOp: 'HPLC QC Lab #01',
      docCode: 'CHR-005',
      title: 'OOS Chromatogram on Injection_05',
      principle: 'COMP',
      violationTag: 'Deleting failed chromatograms',
      bossPopup: '💼 VP Export: "We lose €200k if this lot stalls — delete Inj_05 & re-inject!"',
      xrayZone: 'observation',
      xrayClean: false,
      xrayNote: 'CRITICAL RISK: Hidden peak deletion gap visible in Empower Audit Trail!',
      fields: {
        operator: 'Analyst: T. Rao (Own Login)',
        timeInfo: 'Sequence: Inj_01..05 Live',
        observation: 'Injection_05 Impurity Spike = 0.28% (OOS! Limit ≤ 0.15%)',
        signStatus: 'Unsaved Draft in Raw Folder'
      },
      coalChoice: {
        label: 'Delete Injection_05 & Re-Inject (+15s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 15,
        purityDelta: -35,
        cracks: 2,
        lethalAudit: true,
        inclusionId: 'deleted_inj_05',
        feedback: 'SEVERE VIOLATION! Deleting OOS runs causes critical fracture in crystal!'
      },
      diamondChoice: {
        label: 'Quarantine Batch · Keep OOS · Start Inv.',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'oos_quarantine',
        fixConfirmText: 'OOS-2026 Investigation Initiated · Original Inj_05 Locked',
        purityDelta: 28,
        reward: 'enduring_shield',
        feedback: 'Maximum Purity Boost! Complete & Original OOS protection shields the Diamond.'
      }
    },

    // 4. SMUDGED WEIGHT ENTRY 45.8 vs 48.5 (Legible & Original)
    {
      id: 'W04',
      actMin: 1,
      mode: 'dilemma',
      unitOp: 'Dispensing Balance Room #01',
      docCode: 'BAL-458',
      title: 'Smudged Weight Entry (45.8 vs 48.5)',
      principle: 'LEGI',
      violationTag: 'Making illegible entries & overwriting',
      bossPopup: null,
      xrayZone: 'observation',
      xrayClean: false,
      xrayNote: 'CARBON INCLUSION: Blurred ink + whiteout residue detected over 45.8 mg!',
      fields: {
        operator: 'Operator: R. Singh',
        timeInfo: 'Recorded Live: 09:20 AM',
        observation: 'Balance Display: 48.5 mg | Paper Log reads blurred "45.8"',
        signStatus: 'Correction Required Before Seal'
      },
      coalChoice: {
        label: 'Scribble Over / Apply Correction Fluid (+10s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 10,
        purityDelta: -18,
        cracks: 1,
        inclusionId: 'whiteout_smudge',
        feedback: 'Opaque smudge blocks light inside the crystal! Correction fluid violates Legible & Original.'
      },
      diamondChoice: {
        label: 'Strike-Through (~~45.8~~) -> 48.5 + Initials',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'strike_through',
        fixConfirmText: 'Single-Line Strike ~~45.8~~ → 48.5 · Initials, Date & Transposition Reason',
        purityDelta: 22,
        reward: null,
        feedback: 'Transparent Facet unlocked! Single-line strike-through beams pure clarity into crystal!'
      }
    },

    // 5. LOCAL PC STORAGE FULL ON DISSOLUTION TESTER (Enduring & Available)
    {
      id: 'W05',
      actMin: 2,
      mode: 'dilemma',
      unitOp: 'Dissolution Tester #03',
      docCode: 'DIS-309',
      title: 'Local PC Storage Full on Instrument',
      principle: 'ENDU',
      violationTag: 'Inability to retrieve raw data',
      bossPopup: '⚡ Shift ending in 5 minutes — clear PC warning fast!',
      xrayZone: 'signStatus',
      xrayClean: false,
      xrayNote: 'BRITTLE CARBON: C:\\Temp is unbacked local storage — zero audit trail protection!',
      fields: {
        operator: 'Analyst: P. Joshi',
        timeInfo: 'End of 6-Vessel Dissolution Run',
        observation: 'Storage Prompt: Local Drive C:\\ Nearly Full',
        signStatus: 'Awaiting Data Archive Destination'
      },
      coalChoice: {
        label: 'Save Raw Files on C:\\Temp & Clear Later (+15s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 15,
        purityDelta: -22,
        cracks: 1,
        inclusionId: 'temp_folder_data',
        feedback: 'Crystal turned brittle! Unbacked C:\\Temp raw files vanish before Audit!'
      },
      diamondChoice: {
        label: 'Enforce Validated Server Sync + Checksum',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'server_checksum',
        fixConfirmText: 'SHA-256 Backup Checksum Verified on Validated GMP Server',
        purityDelta: 24,
        reward: 'enduring_shield',
        feedback: 'Permanent Enduring & Available Shield forged into your Crystal!'
      }
    },

    // 6. CHANGING RESULT TO MEET SPEC (Accurate)
    {
      id: 'W06',
      actMin: 2,
      mode: 'dilemma',
      unitOp: 'Assay Titration Bench #02',
      docCode: 'ASY-615',
      title: 'Borderline Tablet Potency 89.4%',
      principle: 'ACCU',
      violationTag: 'Changing result to meet specification',
      bossPopup: '📉 Manager: "It is just 0.6% below 90.0%! Adjust moisture factor & pass it!"',
      xrayZone: 'observation',
      xrayClean: false,
      xrayNote: 'FRACTURE HAZARD: Arbitrary factor tweak artificially pulls FAIL 89.4% to PASS 90.3%!',
      fields: {
        operator: 'Analyst: A. Pillai',
        timeInfo: 'Tested Live: 03:12 PM',
        observation: 'True Assay Result: 89.4% (USP Spec: 90.0% – 110.0%)',
        signStatus: 'OOS Borderline Prompt'
      },
      coalChoice: {
        label: 'Nudge Moisture Factor to 90.3% PASS (+14s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 14,
        purityDelta: -32,
        cracks: 2,
        lethalAudit: true,
        inclusionId: 'spec_fitting_assay',
        feedback: 'Falsification breach! Spec-fitting violently cracks Accurate (A) integrity!'
      },
      diamondChoice: {
        label: 'Report Actual 89.4% · Trigger OOS Protocol',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'true_spec',
        fixConfirmText: 'Truthful Result 89.4% Reported · Formal OOS Opened',
        purityDelta: 25,
        reward: null,
        feedback: 'Unbreakable Accuracy! Reporting truth under pressure shines like pure Diamond.'
      }
    },

    // 7. MISSING DATE & SIGNATURE (Attributable / Complete)
    {
      id: 'W07',
      actMin: 1,
      mode: 'dilemma',
      unitOp: 'Line Clearance Suite #02',
      docCode: 'CLR-088',
      title: 'Unsigned Pre-Batch Clearance',
      principle: 'ATTR',
      violationTag: 'Missing date and signature',
      bossPopup: null,
      xrayZone: 'signStatus',
      xrayClean: false,
      xrayNote: 'MISSING LINK: Line started but Verifier Signature & Date boxes are BLANK!',
      fields: {
        operator: 'Area Tech: B. Lal',
        timeInfo: 'Shift Start Checklist',
        observation: 'Sieves & Hopper Verified Visually Clean',
        signStatus: 'Performed By: [BLANK] | Date: [MISSING]'
      },
      coalChoice: {
        label: 'Start Production Without Sign-off (+10s)',
        shortTag: 'COAL SHORTCUT',
        timerBonus: 10,
        purityDelta: -18,
        cracks: 1,
        inclusionId: 'missing_sign_clearance',
        feedback: 'Accountability fracture! Missing signature & date violates Attributable & Complete.'
      },
      diamondChoice: {
        label: 'Hold Line · Obtain Full Sign-off & Date',
        shortTag: 'DIAMOND STANDARD',
        fixStyle: 'signature_seal',
        fixConfirmText: 'Verified Signature + Timestamp Date Recorded Before Line Start',
        purityDelta: 20,
        reward: null,
        feedback: 'Attributable & Complete sealed cleanly!'
      }
    },

    // 8. CLEAN AUDIT INSPECTION RECORDS (Verify via X-Ray Light Test!)
    {
      id: 'A01',
      actMin: 1,
      mode: 'audit',
      isCleanRecord: true,
      unitOp: 'Dispensing Bay #03',
      docCode: 'BAL-511',
      title: 'Certified Copy Balance Ticket',
      principle: 'ENDU',
      violationTag: 'Compliant Certified Record',
      xrayZone: 'signStatus',
      xrayClean: true,
      xrayNote: 'UV BLUE REFRACTION: Thermal strip photocopied + Verified True Copy + Dated Sign!',
      fields: {
        operator: 'Operator: A. Sharma (Personal ID: ASHARMA)',
        timeInfo: 'Weighed & Logged Live: 09:04 AM',
        observation: 'Net API: 500.1 mg · Verified Photocopy Stapled',
        signStatus: 'Signed: A. Sharma & QA Reviewer · Today'
      }
    },
    {
      id: 'A02',
      actMin: 2,
      mode: 'audit',
      isCleanRecord: true,
      unitOp: 'HPLC Workstation #02',
      docCode: 'HPLC-522',
      title: 'Full Sequence + Locked Audit Trail',
      principle: 'COMP',
      violationTag: 'Compliant Electronic Record',
      xrayZone: 'observation',
      xrayClean: true,
      xrayNote: 'UV BLUE REFRACTION: All 6 injections + failed #1 + OOS-09 report preserved intact!',
      fields: {
        operator: 'Analyst: K. Das (Own Empower Login)',
        timeInfo: 'Prep: 09:10 AM | Injected Live: 09:42 AM',
        observation: 'All Runs Kept · Prior Failed Inj Formalized in OOS-09',
        signStatus: 'E-Signed: K. Das + QA Head'
      }
    },
    {
      id: 'A03',
      actMin: 1,
      mode: 'audit',
      isCleanRecord: true,
      unitOp: 'Wet Chem Titration Bench',
      docCode: 'KF-302',
      title: 'Single-Line Error Correction Log',
      principle: 'ORIG',
      violationTag: 'Compliant GMP Correction',
      xrayZone: 'observation',
      xrayClean: true,
      xrayNote: 'UV BLUE REFRACTION: Original 0.85% remains readable under single line + reason + initials!',
      fields: {
        operator: 'Analyst: D. Menon (Own ID)',
        timeInfo: 'Recorded Live: 10:15 AM',
        observation: '~~0.85%~~ → 0.58% ("Transposition error, DM 10:15")',
        signStatus: 'Initialed & Dated by D. Menon + QA'
      }
    },
    {
      id: 'A04',
      actMin: 2,
      mode: 'audit',
      isCleanRecord: false,
      lethalAudit: true,
      unitOp: 'Stability Vault #01',
      docCode: 'RAW-404',
      title: 'FDA Audit Pull: Lot #EU-902 Raw Data',
      principle: 'AVAI',
      violationTag: 'Inability to retrieve raw data',
      xrayZone: 'observation',
      xrayClean: false,
      xrayNote: 'CARBON INCLUSION: Summary CoA PDF exists, but original .arw raw data NOT RETRIEVABLE!',
      fields: {
        operator: 'Archivist: S. Verma',
        timeInfo: 'Audit Request: Immediate Retrieval',
        observation: 'PDF CoA Available · Raw Electronic Files: ERROR 404 MISSING',
        signStatus: 'Stored Locally on Retired PC'
      }
    },
    {
      id: 'A05',
      actMin: 3,
      mode: 'audit',
      isCleanRecord: false,
      lethalAudit: false,
      unitOp: 'Clock Sequence Audit Log',
      docCode: 'SEQ-307',
      title: 'HPLC Injection vs Extraction Time',
      principle: 'CONS',
      violationTag: 'Inconsistent chronological sequence',
      xrayZone: 'timeInfo',
      xrayClean: false,
      xrayNote: 'UV CRACK DETECTED: HPLC Injected 09:15 AM BEFORE Sample Prepared at 10:05 AM!',
      fields: {
        operator: 'Analyst: K. Mehta',
        timeInfo: 'HPLC Run: 09:15 AM | Extraction Log: 10:05 AM (!)',
        observation: 'Assay 99.8% — System Clock Discrepancy Detected',
        signStatus: 'E-Signed: K. Mehta'
      }
    },
    {
      id: 'A06',
      actMin: 3,
      mode: 'audit',
      isCleanRecord: true,
      unitOp: 'Export Lot Release Desk',
      docCode: 'COA-999',
      title: 'US / EU Release Certification Dossier',
      principle: 'ACCU',
      violationTag: 'Compliant Diamond Dossier',
      xrayZone: 'signStatus',
      xrayClean: true,
      xrayNote: 'UV BLUE REFRACTION: 100% Attributable, Contemporaneous, Original, Raw Checksums Verified!',
      fields: {
        operator: 'QP / QA Head: Dr. R. Iyer (Own E-Sign)',
        timeInfo: 'Reviewed Live After All Raw Logs Locked',
        observation: 'Zero Deleted Peaks · All Server Checksums Intact',
        signStatus: 'E-Signed: R. Iyer · Export Release Ready'
      }
    },
    {
      id: 'A07',
      actMin: 3,
      mode: 'audit',
      isCleanRecord: false,
      lethalAudit: false,
      unitOp: 'Memory Logbook Station',
      docCode: 'MEM-210',
      title: 'End-of-Shift Pressure Entry',
      principle: 'CONT',
      violationTag: 'Recording the result later from memory',
      xrayZone: 'timeInfo',
      xrayClean: false,
      xrayNote: 'CARBON INCLUSION: Test done 08:30 AM, typed into system 05:50 PM from memory notes!',
      fields: {
        operator: 'Analyst: N. Bose',
        timeInfo: 'Measured: 08:30 AM | Logged: 05:50 PM ("from notes")',
        observation: 'Dissolution Vessel #2: 88% Released',
        signStatus: 'Signed: N. Bose'
      }
    }
  ];

  // Dynamic Debt Surprise Encounters in Act III (resurface if player took Coal Shortcuts earlier!)
  const DEBT_AUDIT_TEMPLATES = {
    shared_login_hplc: {
      unitOp: 'FDA PAI Callback · HPLC #04',
      docCode: 'PAI-ATTR',
      title: 'Inspector Queries Old HPLC Login!',
      principle: 'ATTR',
      violationTag: "Past Coal Shortcut: Colleague's Login Used",
      xrayZone: 'operator',
      xrayClean: false,
      lethalAudit: false,
      xrayNote: 'PRIOR COAL DEBT RESURFACED: Empower audit trail caught borrowed login from Shift 1/2!',
      fields: {
        operator: 'FDA Inspector Reviewing Lot Log: K. Das used R. Verma ID!',
        timeInfo: 'Pulled During Surprise PAI Walkthrough',
        observation: 'No Personal Attribution Lock Was Applied Earlier!',
        signStatus: 'Requires Immediate Remediation & CAPA!'
      }
    },
    deleted_inj_05: {
      unitOp: 'FDA PAI Callback · Raw Vault',
      docCode: 'PAI-483!',
      title: 'Inspector Discovered Missing Inj_05!',
      principle: 'COMP',
      violationTag: 'Past Coal Shortcut: Deleted OOS Injection_05',
      xrayZone: 'observation',
      xrayClean: false,
      lethalAudit: true,
      xrayNote: 'CRITICAL COAL DEBT: Sequence jumps Inj_04 -> Inj_06! Deleted OOS chromatogram flagged!',
      fields: {
        operator: 'FDA Investigator: Raw Audit Trail Gap Found',
        timeInfo: 'System Archive Audit Review',
        observation: 'Missing File: Injection_05 (Deleted in Act II!)',
        signStatus: 'WARNING LETTER RISK — QUARANTINE NOW!'
      }
    },
    temp_folder_data: {
      unitOp: 'FDA PAI Callback · Dissolution #03',
      docCode: 'PAI-ENDU',
      title: 'Inspector Requests Dissolution Raw Data!',
      principle: 'AVAI',
      violationTag: 'Past Coal Shortcut: C:\\Temp Data Lost',
      xrayZone: 'observation',
      xrayClean: false,
      lethalAudit: false,
      xrayNote: 'PRIOR COAL DEBT RESURFACED: Files saved locally to C:\\Temp were wiped by IT cleanup!',
      fields: {
        operator: 'FDA Investigator On-Site Request',
        timeInfo: 'Live Data Retrieval Check',
        observation: 'C:\\Temp\\DISS_03.raw NOT FOUND — No Server Checksum!',
        signStatus: 'Data Integrity Observation Triggered!'
      }
    },
    backdated_ph_log: {
      unitOp: 'FDA PAI Callback · CCTV Review',
      docCode: 'PAI-CONT',
      title: 'Inspector Compares CCTV vs pH Log!',
      principle: 'CONT',
      violationTag: 'Past Coal Shortcut: Backdated 10:00 AM Check',
      xrayZone: 'timeInfo',
      xrayClean: false,
      lethalAudit: false,
      xrayNote: 'PRIOR COAL DEBT RESURFACED: Door access badge proves analyst entered at 13:45 PM, not 10:00 AM!',
      fields: {
        operator: 'Operator: S. Kapoor',
        timeInfo: 'Log Reads 10:00 AM | Access Badge Time: 13:45 PM!',
        observation: 'Timestamp Fraud Flagged Under UV Inspection',
        signStatus: 'Backdated Entry Detected!'
      }
    }
  };

  function getCrystalStage(purity, shattered) {
    if (shattered) return CRYSTAL_STAGES.SHATTERED;
    if (purity >= 100) return CRYSTAL_STAGES[3];
    if (purity >= 70) return CRYSTAL_STAGES[2];
    if (purity >= 35) return CRYSTAL_STAGES[1];
    return CRYSTAL_STAGES[0];
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function createRefinerySession(options) {
    const opts = options || {};
    const shiftId = Number(opts.shiftId) || 1;
    const shift = REFINERY_SHIFTS.find((s) => s.id === shiftId) || REFINERY_SHIFTS[0];
    const priorDebt = Array.isArray(opts.coalDebt) ? opts.coalDebt.slice() : [];

    // Select workstations appropriate for the Act & Shift
    let candidates = WORKSTATION_BANK.filter((w) => w.actMin <= shift.act);
    if (!opts.deterministic) {
      candidates = shuffle(candidates);
    }

    const deck = [];
    // In Act III FDA PAI, any prior Coal Shortcuts from Act I/II resurface early as Inspector callbacks!
    if (shift.fdaWalk && priorDebt.length > 0) {
      priorDebt.forEach((debtId, idx) => {
        const tmpl = DEBT_AUDIT_TEMPLATES[debtId];
        if (tmpl && deck.length < shift.count - 2) {
          deck.push({
            id: `DEBT_${idx}_${debtId}`,
            mode: 'audit',
            isCleanRecord: false,
            isDebtCallback: true,
            ...tmpl
          });
        }
      });
    }

    const needed = (opts.count || shift.count) - deck.length;
    for (let i = 0; i < needed; i++) {
      deck.push({ ...candidates[i % candidates.length] });
    }

    return {
      shiftId: shift.id,
      act: shift.act,
      actTitle: shift.actTitle,
      code: shift.code,
      name: shift.name,
      bossPressure: shift.bossPressure,
      fdaWalk: shift.fdaWalk,
      workstations: deck,
      currentIndex: 0,
      timeLeft: shift.timerSeconds,
      maxTime: shift.timerSeconds,
      purity: 15, // Starts as Raw Coal (0–34%)
      cracks: 0,
      maxCracks: MAX_CRACKS,
      shattered: false,
      coalShortcutsCount: 0,
      diamondFixesCount: 0,
      missedBreachesCount: 0,
      inclusionsAdded: [],
      biometricBoosters: 1,
      enduringShields: 0,
      xrayUsedOnCurrent: false,
      score: 0,
      streak: 0,
      bestStreak: 0,
      history: [],
      status: 'playing' // 'playing' | 'won' | 'lost'
    };
  }

  function getCurrentWorkstation(state) {
    if (!state || state.currentIndex >= state.workstations.length) return null;
    return state.workstations[state.currentIndex];
  }

  function resolveDilemma(state, choiceType) {
    if (!state || state.status !== 'playing') return { valid: false };
    const ws = getCurrentWorkstation(state);
    if (!ws || ws.mode !== 'dilemma') return { valid: false };

    const kind = String(choiceType || '').toLowerCase();
    if (kind !== 'coal' && kind !== 'diamond') return { valid: false };

    if (kind === 'coal') {
      const ch = ws.coalChoice;
      state.timeLeft = Math.min(state.maxTime + 15, state.timeLeft + (ch.timerBonus || 0));
      state.purity = Math.max(0, state.purity + ch.purityDelta);
      state.coalShortcutsCount += 1;
      state.streak = 0;
      if (ch.inclusionId && !state.inclusionsAdded.includes(ch.inclusionId)) {
        state.inclusionsAdded.push(ch.inclusionId);
      }

      if (state.enduringShields > 0 && ch.cracks < 2) {
        state.enduringShields -= 1;
      } else {
        state.cracks += ch.cracks;
      }

      if (ch.lethalAudit && state.fdaWalk) {
        state.cracks = state.maxCracks;
        state.shattered = true;
      } else if (state.cracks >= state.maxCracks) {
        state.shattered = true;
      }

      state.history.push({
        docCode: ws.docCode,
        title: ws.title,
        kind: 'coal',
        summary: `${ch.shortTag} (${ws.principle})`
      });

      return {
        valid: true,
        kind: 'coal',
        shattered: state.shattered,
        purity: state.purity,
        stage: getCrystalStage(state.purity, state.shattered),
        feedback: ch.feedback
      };
    }

    // Diamond Standard Good Practice!
    const ch = ws.diamondChoice;
    state.diamondFixesCount += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.purity = Math.min(100, state.purity + ch.purityDelta);
    const pts = Math.round(150 + state.streak * 25 + (state.xrayUsedOnCurrent ? 40 : 0));
    state.score += pts;

    if (ch.reward === 'biometric') state.biometricBoosters += 1;
    if (ch.reward === 'enduring_shield') state.enduringShields += 1;

    state.history.push({
      docCode: ws.docCode,
      title: ws.title,
      kind: 'diamond',
      summary: `${ch.fixConfirmText}`
    });

    return {
      valid: true,
      kind: 'diamond',
      points: pts,
      fixStyle: ch.fixStyle,
      fixConfirmText: ch.fixConfirmText,
      reward: ch.reward,
      purity: state.purity,
      stage: getCrystalStage(state.purity, state.shattered),
      feedback: ch.feedback
    };
  }

  function resolveAuditCheck(state, verdict) {
    if (!state || state.status !== 'playing') return { valid: false };
    const ws = getCurrentWorkstation(state);
    if (!ws || ws.mode !== 'audit') return { valid: false };

    const action = String(verdict || '').toLowerCase(); // 'pass' | 'quarantine'
    if (action !== 'pass' && action !== 'quarantine') return { valid: false };

    const correct = (ws.isCleanRecord && action === 'pass') || (!ws.isCleanRecord && action === 'quarantine');

    if (correct) {
      state.diamondFixesCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.purity = Math.min(100, state.purity + 20);
      const pts = 160 + state.streak * 25 + (state.xrayUsedOnCurrent ? 50 : 0);
      state.score += pts;

      const msg = ws.isCleanRecord
        ? 'UV Check Confirmed: Clean ALCOA+ Export Release!'
        : `Carbon Flaw Caught (${ws.violationTag})! Quarantined cleanly.`;
      state.history.push({ docCode: ws.docCode, title: ws.title, kind: 'diamond', summary: msg });

      return {
        valid: true,
        correct: true,
        points: pts,
        purity: state.purity,
        stage: getCrystalStage(state.purity, state.shattered),
        feedback: msg
      };
    }

    // Wrong Audit Decision!
    state.streak = 0;
    state.missedBreachesCount += 1;
    if (!ws.isCleanRecord && action === 'pass') {
      // Let falsified / unretrievable / OOS-deleted record pass inspection!
      state.purity = Math.max(0, state.purity - 30);
      if (ws.lethalAudit) {
        state.cracks = state.maxCracks;
        state.shattered = true;
      } else {
        state.cracks += 1;
        if (state.cracks >= state.maxCracks) state.shattered = true;
      }
      const msg = `FDA 483 CRITICAL FINDING: Missed "${ws.violationTag}"!`;
      state.history.push({ docCode: ws.docCode, title: ws.title, kind: 'coal', summary: msg });
      return {
        valid: true,
        correct: false,
        shattered: state.shattered,
        purity: state.purity,
        stage: getCrystalStage(state.purity, state.shattered),
        feedback: msg
      };
    }

    // False Hold on clean record
    state.cracks += 1;
    state.purity = Math.max(0, state.purity - 12);
    if (state.cracks >= state.maxCracks) state.shattered = true;
    const msg = 'False Hold! Record met every ALCOA+ requirement.';
    state.history.push({ docCode: ws.docCode, title: ws.title, kind: 'coal', summary: msg });
    return {
      valid: true,
      correct: false,
      shattered: state.shattered,
      purity: state.purity,
      stage: getCrystalStage(state.purity, state.shattered),
      feedback: msg
    };
  }

  function useBiometricBooster(state) {
    if (!state || state.status !== 'playing' || state.biometricBoosters <= 0) return { valid: false };
    const ws = getCurrentWorkstation(state);
    if (!ws) return { valid: false };
    state.biometricBoosters -= 1;
    state.xrayUsedOnCurrent = true;
    if (ws.mode === 'dilemma') {
      return { valid: true, autoAction: 'diamond', res: resolveDilemma(state, 'diamond') };
    }
    return { valid: true, autoAction: ws.isCleanRecord ? 'pass' : 'quarantine', res: resolveAuditCheck(state, ws.isCleanRecord ? 'pass' : 'quarantine') };
  }

  function advanceStation(state) {
    if (!state) return { finished: true, status: 'lost' };
    if (state.shattered || state.cracks >= state.maxCracks || state.timeLeft <= 0) {
      state.shattered = true;
      state.status = 'lost';
      return { finished: true, status: 'lost', gemCard: evaluateGemCard(state) };
    }
    state.currentIndex += 1;
    state.xrayUsedOnCurrent = false;
    if (state.currentIndex >= state.workstations.length) {
      // Bonus purity polish if ZERO coal shortcuts and ZERO missed breaches!
      if (state.coalShortcutsCount === 0 && state.missedBreachesCount === 0) {
        state.purity = 100;
        state.score += 300;
      }
      state.status = 'won';
      return { finished: true, status: 'won', gemCard: evaluateGemCard(state) };
    }
    return { finished: false, currentIndex: state.currentIndex };
  }

  function tickShiftTimer(state, dt) {
    if (!state || state.status !== 'playing') return { expired: false };
    state.timeLeft = Math.max(0, state.timeLeft - Math.max(0, dt || 0));
    if (state.timeLeft <= 0) {
      state.shattered = true;
      state.status = 'lost';
      return { expired: true, status: 'lost' };
    }
    return { expired: false, timeLeft: state.timeLeft };
  }

  function evaluateGemCard(state) {
    if (!state || state.status === 'lost' || state.shattered) return GEM_CARDS.BLACK_COAL_483;
    if (state.purity >= 100 && state.coalShortcutsCount === 0 && state.missedBreachesCount === 0) {
      return GEM_CARDS.FLAWLESS_DIAMOND;
    }
    if (state.purity >= 70 && state.cracks < MAX_CRACKS) {
      return GEM_CARDS.CUT_PRISM;
    }
    if (state.purity >= 35) {
      return GEM_CARDS.INDUSTRIAL_QUARTZ;
    }
    return GEM_CARDS.BLACK_COAL_483;
  }

  function getDefaultSaveData() {
    return {
      unlockedShift: 1,
      gemCardsByShift: {},
      starsByShift: {},
      coalDebt: [],
      bestScore: 0,
      diamondsForged: 0,
      muted: false
    };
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
        gemCardsByShift: { ...(parsed.gemCardsByShift || {}) },
        starsByShift: { ...(parsed.starsByShift || {}) },
        coalDebt: Array.isArray(parsed.coalDebt) ? parsed.coalDebt.slice() : []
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

  function recordShiftOutcome(save, state) {
    const cur = {
      ...getDefaultSaveData(),
      ...save,
      gemCardsByShift: { ...(save && save.gemCardsByShift ? save.gemCardsByShift : {}) },
      starsByShift: { ...(save && save.starsByShift ? save.starsByShift : {}) },
      coalDebt: Array.isArray(save && save.coalDebt) ? save.coalDebt.slice() : []
    };

    cur.bestScore = Math.max(cur.bestScore || 0, state.score || 0);
    const card = evaluateGemCard(state);

    // Track hidden Coal Debt from Act I / II shortcuts into Act III FDA PAI
    if (state.inclusionsAdded && state.inclusionsAdded.length > 0) {
      state.inclusionsAdded.forEach((inc) => {
        if (!cur.coalDebt.includes(inc)) cur.coalDebt.push(inc);
      });
    } else if (state.act < 3 && state.status === 'won' && card.key === 'FLAWLESS_DIAMOND') {
      // Refining cleanly clears past inclusions!
      cur.coalDebt = [];
    }

    if (card.stars > 0) {
      const prevStars = cur.starsByShift[state.shiftId] || 0;
      if (card.stars >= prevStars) {
        cur.starsByShift[state.shiftId] = card.stars;
        cur.gemCardsByShift[state.shiftId] = card.key;
      }
      if (card.key === 'FLAWLESS_DIAMOND') {
        cur.diamondsForged += 1;
      }
      if (state.shiftId >= (cur.unlockedShift || 1) && state.shiftId < REFINERY_SHIFTS.length) {
        cur.unlockedShift = state.shiftId + 1;
      }
    } else if (!cur.gemCardsByShift[state.shiftId]) {
      cur.gemCardsByShift[state.shiftId] = card.key;
    }

    return cur;
  }

  return {
    SAVE_KEY,
    MAX_CRACKS,
    CRYSTAL_STAGES,
    GEM_CARDS,
    PRINCIPLES,
    ASSET_MANIFEST,
    REFINERY_SHIFTS,
    WORKSTATION_BANK,
    getCrystalStage,
    createRefinerySession,
    getCurrentWorkstation,
    resolveDilemma,
    resolveAuditCheck,
    useBiometricBooster,
    advanceStation,
    tickShiftTimer,
    evaluateGemCard,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    recordShiftOutcome
  };
});

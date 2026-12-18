/**
 * Jet Set Go — Core Flight, Altitude & Quiz Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.JetSetGoCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTION_READ_LIMIT = 5.0;
  const QUESTION_TIME_LIMIT = 5.0;
  const ANSWER_CHECK_LIMIT = 3.0;
  const TOTAL_QUESTIONS = 10;
  const TOTAL_DISTANCE_KM = 545;
  const MAX_ALTITUDE_FT = 30000;
  const ALTITUDE_STEP_FT = 15000;
  const SAVE_KEY = 'rc_jet_set_go_save_v1';

  const LOCATIONS = [
    { code: 'HYD', name: 'Hyderabad', region: 'India', lat: 17.385, lon: 78.487 },
    { code: 'VTZ', name: 'Visakhapatnam', region: 'India', lat: 17.687, lon: 83.218 },
    { code: 'TIR', name: 'Naidupeta', region: 'India', lat: 13.902, lon: 79.894 },
    { code: 'JAI', name: 'Rajasthan', region: 'India', lat: 26.912, lon: 75.787 },
    { code: 'DEL', name: 'Delhi', region: 'India', lat: 28.614, lon: 77.209 },
    { code: 'IAD', name: 'USA', region: 'North America', lat: 38.907, lon: -77.037 },
    { code: 'YOW', name: 'Canada', region: 'North America', lat: 45.421, lon: -75.697 },
    { code: 'MEX', name: 'Mexico', region: 'North America', lat: 19.433, lon: -99.133 },
    { code: 'BSB', name: 'Brazil', region: 'South America', lat: -15.794, lon: -47.883 },
    { code: 'BOG', name: 'Colombia', region: 'South America', lat: 4.711, lon: -74.072 },
    { code: 'AMS', name: 'Netherlands', region: 'Europe', lat: 52.368, lon: 4.904 },
    { code: 'LHR', name: 'United Kingdom', region: 'Europe', lat: 51.507, lon: -0.128 },
    { code: 'WAW', name: 'Poland', region: 'Europe', lat: 52.230, lon: 21.012 },
    { code: 'PRG', name: 'Czech Republic', region: 'Europe', lat: 50.075, lon: 14.438 },
    { code: 'BER', name: 'Germany', region: 'Europe', lat: 52.520, lon: 13.405 },
    { code: 'FCO', name: 'Italy', region: 'Europe', lat: 41.903, lon: 12.496 },
    { code: 'CDG', name: 'France', region: 'Europe', lat: 48.857, lon: 2.352 },
    { code: 'MAD', name: 'Spain', region: 'Europe', lat: 40.417, lon: -3.704 },
    { code: 'LIS', name: 'Portugal', region: 'Europe', lat: 38.722, lon: -9.139 },
    { code: 'MLA', name: 'Malta', region: 'Europe', lat: 35.899, lon: 14.515 },
    { code: 'KBP', name: 'Ukraine', region: 'Europe', lat: 50.450, lon: 30.523 },
    { code: 'OTP', name: 'Romania', region: 'Europe', lat: 44.427, lon: 26.102 },
    { code: 'SVO', name: 'Russia', region: 'Russia', lat: 55.756, lon: 37.617 },
    { code: 'ABV', name: 'Nigeria', region: 'Africa', lat: 9.076, lon: 7.399 },
    { code: 'ADD', name: 'Ethiopia', region: 'Africa', lat: 9.030, lon: 38.740 },
    { code: 'NBO', name: 'Kenya', region: 'Africa', lat: -1.292, lon: 36.822 },
    { code: 'DOD', name: 'Tanzania', region: 'Africa', lat: -6.792, lon: 39.208 },
    { code: 'HND', name: 'Japan', region: 'Asia', lat: 35.676, lon: 139.650 },
    { code: 'PEK', name: 'China', region: 'Asia', lat: 39.904, lon: 116.407 },
    { code: 'HKG', name: 'Hong Kong', region: 'Asia', lat: 22.319, lon: 114.169 },
    { code: 'HAN', name: 'Vietnam', region: 'Asia', lat: 21.028, lon: 105.854 },
    { code: 'BKK', name: 'Thailand', region: 'Asia', lat: 13.756, lon: 100.502 }
  ];

  function computeDistanceKm(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLon / 2);
    const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
    const km = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return Math.max(250, Math.round(km / 10) * 10);
  }

  function createRandomRoute() {
    const fromIdx = Math.floor(Math.random() * LOCATIONS.length);
    let toIdx = Math.floor(Math.random() * (LOCATIONS.length - 1));
    if (toIdx >= fromIdx) toIdx += 1;
    const from = LOCATIONS[fromIdx];
    const to = LOCATIONS[toIdx];
    return {
      fromCode: from.code,
      fromCity: from.name,
      toCode: to.code,
      toCity: to.name,
      totalKm: computeDistanceKm(from, to)
    };
  }

  const ROUTE = {
    fromCode: 'HYD',
    fromCity: 'Hyderabad',
    toCode: 'VTZ',
    toCity: 'Visakhapatnam',
    totalKm: TOTAL_DISTANCE_KM
  };

  const ASSET_MANIFEST = {
    images: [
      'assets/jet-set-go-assets/jsg-game-icon-500x500.webp',
      'assets/jet-set-go-assets/jsg-next-button.webp',
      'assets/jet-set-go-assets/jsg-page-1-title-page/jsg-page-1-title-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-1-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-2-demo.gif',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-3-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-4-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-5-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-6-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-7-demo.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-page-3-home-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-play-button.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-demo-button.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-game-play-bg.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-question-base panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-question-panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-option-panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-1-correct-answer-pop-up.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-2-wrong-answer-pop-up.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-3-time-up-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-4-altitude-recovered-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-5-critical-altitude-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-6-level-failed-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-7-level-complete-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-continue-button.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-retry-button.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-1-star-earned-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-2-star-already-earned-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-play-again-button.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-star.webp'
    ],
    audio: [
      'assets/jet-set-go-assets/audio/game-bgm1.mp3',
      'assets/jet-set-go-assets/audio/flight-ambience.mp3',
      'assets/jet-set-go-assets/audio/question-answer-pop-up.mp3',
      'assets/jet-set-go-assets/audio/correct-answer.mp3',
      'assets/jet-set-go-assets/audio/low-altitude.mp3',
      'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
      'assets/jet-set-go-assets/audio/mayday-mayday.mp3',
      'assets/jet-set-go-assets/audio/final-destination-reached.mp3'
    ]
  };

  const DEFAULT_QUESTIONS = [
    { id: 1, question: 'Does a peak in the next blank prove the needle caused the carryover?', A: 'It proves the needle caused it', B: 'Carryover can come from other sources', answer: 'B' },
    { id: 2, question: 'Does leaving a sample on the bench confirm it reached the required temperature?', A: 'Bench time confirms the temperature', B: 'Measure the temperature to confirm', answer: 'B' },
    { id: 3, question: 'If reserve liquid is allowed, should it keep the pipette tip submerged while drawing?', A: 'Use reserve liquid to keep the tip submerged', B: 'Never use reserve liquid', answer: 'A' },
    { id: 4, question: 'Is it safe to run a motorised pestle near the balance if its door is closed?', A: 'A closed door makes it safe', B: 'Vibration still disturbs the reading', answer: 'B' },
    { id: 5, question: 'Can a clear heated sample be used before it reaches the method temperature?', A: 'A clear sample can be used', B: 'Wait for the method temperature', answer: 'B' },
    { id: 6, question: 'Replace a chipped mortar even if the chip is outside the crushing area?', A: 'Replace any chipped mortar', B: 'Keep using it if the chip is outside', answer: 'A' },
    { id: 7, question: 'Is a gap between sonicator flasks needed only for different samples?', A: 'Only different samples need a gap', B: 'Always keep the specified gap', answer: 'B' },
    { id: 8, question: 'Replace a worn pipette bulb even if it still fills smoothly?', A: 'Replace a worn bulb', B: 'Keep using it while it fills smoothly', answer: 'A' },
    { id: 9, question: 'Can different samples be crushed side by side if separate mortars are used?', A: 'Separate mortars make it safe', B: 'It still risks cross-contamination', answer: 'B' },
    { id: 10, question: 'Do vial positions in the sequence remove the need for Standard/Sample labels?', A: 'Positions are enough', B: 'Always label Standard and Sample', answer: 'B' },
    { id: 11, question: 'Can injections start while the mobile phase is still being mixed?', A: 'Start injecting while mixing', B: 'Finish the mobile phase first', answer: 'B' },
    { id: 12, question: 'Can HPLC water be used past its expiry date if it looks clear?', A: 'Clear water is usable', B: 'Never use it past expiry', answer: 'B' },
    { id: 13, question: 'Can a pipette that draws in air take up less liquid than required?', A: 'Air reduces the volume drawn', B: 'Air does not affect the volume', answer: 'A' },
    { id: 14, question: 'Can extra sonication time replace the required hand-shaking steps?', A: 'Longer sonication replaces shaking', B: 'Always do the shaking steps', answer: 'B' },
    { id: 15, question: 'Does topping up expired HPLC water with fresh water make it usable?', A: 'Topping up makes it usable', B: 'Discard expired HPLC water', answer: 'B' },
    { id: 16, question: 'Plate Count measures...', A: 'It measures peak symmetry', B: 'It measures column efficiency', answer: 'B' },
    { id: 17, question: 'Tailing Factor measures...', A: 'It measures time through the column', B: 'It measures peak symmetry', answer: 'B' },
    { id: 18, question: 'A chipped pipette: keep it as a backup, or set it aside and report it?', A: 'Keep it at the bench as a backup', B: 'Set it aside and report it', answer: 'B' },
    { id: 19, question: 'Can a clean pipette draw directly from the stock bottle for one transfer?', A: 'A clean pipette can go in the stock', B: 'Never pipette from the stock bottle', answer: 'B' },
    { id: 20, question: 'Does a normal pressure reading justify delaying a guard-column filter change?', A: 'Delay it while pressure is normal', B: 'Replace it on schedule', answer: 'B' },
    { id: 21, question: 'Stop the sonicator as soon as the sample dissolves?', A: 'Stop once it dissolves', B: 'Run the full specified time', answer: 'B' },
    { id: 22, question: 'Pressure fluctuation: most likely cause?', A: 'Caused by an air bubble', B: 'Caused by mobile phase variation', answer: 'A' },
    { id: 23, question: 'Does adding fresh water make contaminated sonicator water reusable?', A: 'Fresh water makes it reusable', B: 'Replace contaminated water', answer: 'B' },
    { id: 24, question: 'Should the HPLC purge valve stay open after purging?', A: 'Leave it open during the run', B: 'Close it after purging', answer: 'B' },
    { id: 25, question: 'Can weighed powder go into freshly washed, still-wet glassware?', A: 'Wet glassware is fine', B: 'Use clean, dry glassware', answer: 'B' },
    { id: 26, question: 'Can system suitability be run after the sample analysis?', A: 'SST can come after the samples', B: 'SST must pass before samples', answer: 'B' },
    { id: 27, question: 'Can flasks touch in the sonicator if they are held firmly?', A: 'Firmly held flasks can touch', B: 'Flasks must never touch', answer: 'B' },
    { id: 28, question: 'Can a smaller flask be overfilled to fit a larger sample in the sonicator?', A: 'Overfill to fit the sample', B: 'Use the STP flask size', answer: 'B' },
    { id: 29, question: 'Close the reagent bottle between additions, even if reused shortly?', A: 'Close it between additions', B: 'Leave it open if reused soon', answer: 'A' },
    { id: 30, question: 'Can grinding near an analytical balance make the reading unstable?', A: 'Grinding vibration disturbs it', B: 'Grinding has no effect', answer: 'A' },
    { id: 31, question: 'If only one sample is weighed, can glassware be labelled afterwards?', A: 'Label it after weighing', B: 'Label before weighing', answer: 'B' },
    { id: 32, question: 'Is tilting the beaker OK even if the pipette tip becomes exposed?', A: 'Tilting is enough', B: 'Keep the tip submerged', answer: 'B' },
    { id: 33, question: 'Use a slightly chipped pestle if its crushing surface feels smooth?', A: 'A smooth surface is enough', B: 'Replace a chipped pestle', answer: 'B' },
    { id: 34, question: 'Use a larger volumetric flask if you change the calculation to match?', A: 'Adjust the calculation', B: 'Use the specified flask', answer: 'B' },
    { id: 35, question: 'Check the sonicator bath temperature even if the last batch used the same setting?', A: 'Check it every time', B: 'Skip it if the setting is the same', answer: 'A' },
    { id: 36, question: 'Can Standard and Sample vials be identified by how much liquid they hold?', A: 'Liquid volume is enough to tell them apart', B: 'Identify vials only by their labels', answer: 'B' },
    { id: 37, question: 'Do the weekly HPLC wash even if the system was used only once?', A: 'Wash weekly regardless of use', B: 'Skip it after light use', answer: 'A' },
    { id: 38, question: 'Can nearby dissolution time points be combined into one collection?', A: 'Combine nearby time points', B: 'Collect each point on time', answer: 'B' },
    { id: 39, question: 'Unknown peak: correct action?', A: 'Perform Investigate', B: 'Investigate Immediately', answer: 'A' },
    { id: 40, question: 'Pressure spike: correct action?', A: 'Investigate Immediately', B: 'Perform Investigate', answer: 'A' },
    { id: 41, question: 'Load a vial with a smudged label if you remember its position?', A: 'Memory of position is enough', B: 'Relabel or replace the vial', answer: 'B' },
    { id: 42, question: 'Can the wrong wash or storage solvent reduce column performance?', A: 'It reduces performance', B: 'Any solvent is fine for wash and storage', answer: 'A' },
    { id: 43, question: 'Is leftover mobile phase enough if the inlet filter sits above it?', A: 'Leftover liquid is enough', B: 'The inlet filter must stay submerged', answer: 'B' },
    { id: 44, question: 'Retention Time indicates...', A: 'It indicates column efficiency', B: 'It identifies the compound', answer: 'B' },
    { id: 45, question: 'If the flask is filled above the mark, does removing the extra restore the concentration?', A: 'Removing the extra fixes it', B: 'Follow the approved overfill procedure', answer: 'B' },
    { id: 46, question: 'Can a column fitting stay slightly loose if no leak is visible?', A: 'Slightly loose is fine', B: 'Tighten it before the run', answer: 'B' },
    { id: 47, question: 'Is a sonicator temperature slightly above the STP limit OK to save time?', A: 'Slightly above is fine', B: 'Stay within the STP limit', answer: 'B' },
    { id: 48, question: 'Use a pipette with a slightly chipped tip if it drains smoothly?', A: 'Use it if it drains smoothly', B: 'Replace a chipped pipette', answer: 'B' },
    { id: 49, question: 'Record the weight once it reaches target, even if the reading is unstable?', A: 'Record at target', B: 'Wait for a stable reading', answer: 'B' },
    { id: 50, question: 'Is a clear solution with a small undissolved deposit ready for the next step?', A: 'It is ready for the next step', B: 'Dissolve it completely first', answer: 'B' },
    { id: 51, question: 'Can a sample vial be used as a volumetric flask stopper?', A: 'A vial can be the stopper', B: 'Use the proper stopper', answer: 'B' },
    { id: 52, question: 'Can the same spatula be used across batches of the same product?', A: 'Same product, same spatula', B: 'Use a clean spatula each batch', answer: 'B' },
    { id: 53, question: 'Skip the balance calibration check if it reads zero?', A: 'Zero means calibrated', B: 'Always check calibration status', answer: 'B' },
    { id: 54, question: 'Resolution measures...', A: 'It measures repeatability', B: 'It measures peak separation', answer: 'B' },
    { id: 55, question: 'Is the levelling bubble optional if the reading is stable?', A: 'A stable reading is enough', B: 'Centre the levelling bubble', answer: 'B' },
    { id: 56, question: 'Can bottles of the same concentrated acid share caps?', A: 'Same acid can share caps', B: 'Each bottle keeps its own cap', answer: 'B' },
    { id: 57, question: 'Can a new column use the old column\'s flush settings if dimensions match?', A: 'Reuse the old column\'s settings', B: 'Use the new column\'s settings', answer: 'B' },
    { id: 58, question: 'Check the sonicator water level after loading the flasks?', A: 'Check it after loading', B: 'Checking before loading is enough', answer: 'A' },
    { id: 59, question: 'Can a tray change slots without a sequence check?', A: 'No sequence check is needed', B: 'Recheck the sequence after a move', answer: 'B' },
    { id: 60, question: 'Can the paper boat be off-centre if the reading is stable?', A: 'Off-centre is fine', B: 'Always centre the boat', answer: 'B' },
    { id: 61, question: 'Record several sample weights together at the end?', A: 'Record them together later', B: 'Record each weight immediately', answer: 'B' },
    { id: 62, question: 'Can spilled sample beside the boat stay until weighing is done?', A: 'Leave it until done', B: 'Clean the spill at once', answer: 'B' },
    { id: 63, question: 'Is HPLC baseline drift normal and never investigated?', A: 'Drift is always normal', B: 'Investigate baseline drift', answer: 'B' },
    { id: 64, question: 'Is a quick rinse enough for pipette conditioning when busy?', A: 'A quick rinse will do', B: 'Condition the pipette fully', answer: 'B' },
    { id: 65, question: 'Is a small non-zero balance reading OK before weighing a large sample?', A: 'A small reading is fine', B: 'Zero the balance first', answer: 'B' },
    { id: 66, question: 'Skip cleaning the balance if the next analyst uses the same chemical?', A: 'Cleaning can be skipped', B: 'Clean the balance after use', answer: 'B' },
    { id: 67, question: 'Can a short sonicator cycle run with a low water level?', A: 'A short cycle is fine', B: 'Keep the minimum water level', answer: 'B' },
    { id: 68, question: 'Let a warm solution cool before making up to the mark?', A: 'Cool it first', B: 'Make up to volume while warm', answer: 'A' },
    { id: 69, question: 'Does membrane filter colour confirm its pore size?', A: 'Colour confirms pore size', B: 'Check the label or certificate', answer: 'B' },
    { id: 70, question: 'Can a blank injected after a sample reveal carryover?', A: 'A blank reveals carryover', B: 'A blank shows nothing useful', answer: 'A' },
    { id: 71, question: 'If the sonicator is unavailable, can samples be hand-shaken for the same time?', A: 'Hand-shake for the same time', B: 'Use the required sonicator', answer: 'B' },
    { id: 72, question: 'Filter after sonication even if no particles are visible?', A: 'Always filter as required', B: 'Skip it if it looks clear', answer: 'A' },
    { id: 73, question: 'SST failure: correct action?', A: 'Inform Supervisor', B: 'Initiate Incident', answer: 'A' },
    { id: 74, question: 'Skip taring the paper boat if the balance is already zeroed?', A: 'Taring can be skipped', B: 'Tare the boat every time', answer: 'B' },
    { id: 75, question: 'Retention time shift: most likely cause?', A: 'Caused by mobile phase variation', B: 'Caused by column deterioration', answer: 'A' },
    { id: 76, question: 'Can two clear prepared solvents be swapped if their caps are the same colour?', A: 'Same cap colour is enough', B: 'Confirm the solvent label', answer: 'B' },
    { id: 77, question: 'Can a blocked reservoir suction filter reduce solvent flow to the pump?', A: 'It reduces flow to the pump', B: 'It has no effect', answer: 'A' },
    { id: 78, question: 'Can a wrong mobile phase mix change separation, retention time and peak shape?', A: 'It changes the results', B: 'Small mix errors don\'t matter', answer: 'A' },
    { id: 79, question: 'Wrong standard used: correct action?', A: 'Initiate Incident', B: 'Inform Supervisor', answer: 'A' },
    { id: 80, question: 'Can a different grade be used if the chemical name matches?', A: 'Same name is enough', B: 'Use the specified grade', answer: 'B' },
    { id: 81, question: 'Can filtered tap water replace HPLC-grade water in mobile phase?', A: 'Filtered tap water is fine', B: 'Use HPLC-grade water only', answer: 'B' },
    { id: 82, question: 'Peak tailing: most likely cause?', A: 'Caused by column deterioration', B: 'Caused by mobile phase variation', answer: 'A' },
    { id: 83, question: 'Is a flask with a small neck crack usable if liquid stays below the crack?', A: 'Below the crack is fine', B: 'Discard a cracked flask', answer: 'B' },
    { id: 84, question: 'Low pressure: most likely cause?', A: 'Caused by a leakage', B: 'Caused by an air bubble', answer: 'A' },
    { id: 85, question: 'Can the balance door stay open if no fan is nearby?', A: 'Open is fine without a fan', B: 'Close the door while weighing', answer: 'B' },
    { id: 86, question: 'Can old mobile phase be topped up with a fresh batch?', A: 'Topping up is fine', B: 'Prepare a fresh batch', answer: 'B' },
    { id: 87, question: 'Can moisture-loaded silica be reused after oven drying without checking the procedure?', A: 'Oven drying is enough', B: 'Follow the approved procedure', answer: 'B' },
    { id: 88, question: '%RSD measures...', A: 'It measures peak separation', B: 'It measures precision', answer: 'B' },
    { id: 89, question: 'Count sonication time only after the sonicator starts?', A: 'Start timing once it runs', B: 'Include the start-up time', answer: 'A' },
    { id: 90, question: 'Can the same gloves be used across batches of one product if residue is small?', A: 'Small residue is fine', B: 'Change gloves for each batch', answer: 'B' },
    { id: 91, question: 'Check the balance for residue even if the pan looks clean?', A: 'Check it every time', B: 'A clean-looking pan is enough', answer: 'A' },
    { id: 92, question: 'Can boat paper be reused when weighing the same chemical?', A: 'Reusing it is fine', B: 'Use a fresh boat paper', answer: 'B' },
    { id: 93, question: 'After pressing Start, check that the sonicator is working?', A: 'Confirm it is running', B: 'Pressing Start is enough', answer: 'A' },
    { id: 94, question: 'High pressure: most likely cause?', A: 'Caused by a column blockage', B: 'Caused by an air bubble', answer: 'A' },
    { id: 95, question: 'Can an extra needle wash help with needle carryover if the procedure allows?', A: 'An extra wash helps if the procedure allows', B: 'An extra needle wash never helps', answer: 'A' },
    { id: 96, question: 'Does column oven temperature have no effect on retention time?', A: 'It has no effect', B: 'It affects retention time', answer: 'B' },
    { id: 97, question: 'Can the needle wash replace the seal wash if both use the same liquid?', A: 'One wash is enough if the liquid matches', B: 'Both washes are required', answer: 'B' },
    { id: 98, question: 'Can the HPLC sequence be programmed from memory without checking the STP?', A: 'From memory is fine', B: 'Always check the STP', answer: 'B' },
    { id: 99, question: 'Can residue in the detector flow cell affect readings?', A: 'Residue affects readings', B: 'Residue has no effect', answer: 'A' },
    { id: 100, question: 'Can a filter with the right pore size be used without checking its membrane material?', A: 'Pore size is enough', B: 'Check the membrane material too', answer: 'B' }
  ];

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

  function createFlightSession(options) {
    const opts = options || {};
    const pool = opts.deterministic ? DEFAULT_QUESTIONS.slice() : shuffle(DEFAULT_QUESTIONS);
    const questions = pool.slice(0, TOTAL_QUESTIONS).map((q) => ({ ...q }));
    const route = opts.route || (opts.deterministic ? { ...ROUTE } : createRandomRoute());

    return {
      route,
      totalDistanceKm: route.totalKm || TOTAL_DISTANCE_KM,
      questions,
      currentIndex: 0,
      timeLeft: QUESTION_TIME_LIMIT,
      altitudeFt: MAX_ALTITUDE_FT,
      consecutiveMistakes: 0,
      distanceKm: 0,
      correctCount: 0,
      wrongCount: 0,
      score: 0,
      feedPoints: 0,
      feedLog: [],
      awaitingNext: false,
      status: 'playing' // 'playing' | 'crashed' | 'landed'
    };
  }

  function calculateFeedPoints(timeLeftSec, isCorrect) {
    const exactTimeLeftSec = Number(Math.max(0, Math.min(QUESTION_TIME_LIMIT, timeLeftSec || 0)).toFixed(3));
    const responseTimeSec = Number(Math.max(0, QUESTION_TIME_LIMIT - exactTimeLeftSec).toFixed(3));
    const validWin = !!isCorrect && exactTimeLeftSec > 0;
    const remainingSec = validWin ? Math.min(QUESTION_TIME_LIMIT, Math.max(1, Math.ceil(exactTimeLeftSec))) : 0;
    const multiplier = validWin ? 2 : 0;
    const points = remainingSec * multiplier;
    return {
      isCorrect: !!isCorrect,
      timeWindowSec: QUESTION_TIME_LIMIT,
      remainingSec,
      multiplier,
      points,
      exactTimeLeftSec,
      responseTimeSec,
      exactPoints: validWin ? Number((exactTimeLeftSec * 2).toFixed(2)) : 0,
      formula: `${remainingSec}*${multiplier} = ${points}`
    };
  }

  function appendFeedLog(state, q, choiceKey, isCorrect, timedOut, timeLeftAtEvent) {
    const calc = calculateFeedPoints(timeLeftAtEvent, isCorrect);
    const entry = {
      questionIndex: state.currentIndex + 1,
      questionId: q ? q.id : null,
      choice: choiceKey || null,
      timedOut: !!timedOut,
      ...calc,
      answeredAt: new Date().toISOString()
    };
    state.feedPoints = (state.feedPoints || 0) + calc.points;
    if (!Array.isArray(state.feedLog)) state.feedLog = [];
    state.feedLog.push(entry);
    entry.cumulativeFeedPoints = state.feedPoints;
    return entry;
  }

  function getCurrentQuestion(state) {
    if (!state || state.currentIndex >= state.questions.length) return null;
    return state.questions[state.currentIndex];
  }

  function submitAnswer(state, choiceKey) {
    if (!state || state.status !== 'playing' || state.awaitingNext) return { valid: false };
    const q = getCurrentQuestion(state);
    if (!q) return { valid: false };

    const chosen = String(choiceKey || '').toUpperCase();
    if (chosen !== 'A' && chosen !== 'B') return { valid: false };

    state.awaitingNext = true;
    const isCorrect = chosen === q.answer;
    const feed = appendFeedLog(state, q, chosen, isCorrect, false, state.timeLeft);
    const totalKm = state.totalDistanceKm || TOTAL_DISTANCE_KM;
    const kmStep = totalKm / state.questions.length;

    if (isCorrect) {
      const wasRecovering = state.consecutiveMistakes > 0 || state.altitudeFt < MAX_ALTITUDE_FT;
      state.consecutiveMistakes = 0;
      state.altitudeFt = Math.min(MAX_ALTITUDE_FT, state.altitudeFt + ALTITUDE_STEP_FT);
      state.correctCount += 1;
      state.distanceKm = Math.min(totalKm, Math.round((state.currentIndex + 1) * kmStep));
      state.score += 100 + Math.round(state.timeLeft * 30);
      return {
        valid: true,
        correct: true,
        recovered: wasRecovering,
        altitudeFt: state.altitudeFt,
        distanceKm: state.distanceKm,
        correctAnswer: q.answer,
        correctText: q[q.answer],
        feed
      };
    }

    state.consecutiveMistakes += 1;
    state.wrongCount += 1;
    state.altitudeFt = Math.max(0, state.altitudeFt - ALTITUDE_STEP_FT);
    const crashed = state.consecutiveMistakes >= 2 || state.altitudeFt <= 0;
    if (crashed) {
      state.altitudeFt = 0;
      state.status = 'crashed';
    }
    return {
      valid: true,
      correct: false,
      timedOut: false,
      mistakeStage: state.consecutiveMistakes,
      critical: state.consecutiveMistakes === 1 && !crashed,
      crashed,
      altitudeFt: state.altitudeFt,
      correctAnswer: q.answer,
      correctText: q[q.answer],
      feed
    };
  }

  function tickTimer(state, dt) {
    if (!state || state.status !== 'playing' || state.awaitingNext) return { expired: false };
    state.timeLeft = Math.max(0, state.timeLeft - Math.max(0, dt || 0));
    if (state.timeLeft <= 0) {
      state.awaitingNext = true;
      state.consecutiveMistakes += 1;
      state.wrongCount += 1;
      state.altitudeFt = 0;
      state.status = 'crashed';
      const q = getCurrentQuestion(state);
      const feed = appendFeedLog(state, q, null, false, true, 0);
      return {
        expired: true,
        critical: true,
        crashed: true,
        altitudeFt: 0,
        correctAnswer: q ? q.answer : 'A',
        correctText: q ? q[q.answer] : '',
        feed
      };
    }
    return { expired: false, timeLeft: state.timeLeft };
  }

  function nextQuestion(state) {
    if (!state) return { finished: true, status: 'crashed' };
    if (state.status === 'crashed') return { finished: true, status: 'crashed' };
    state.currentIndex += 1;
    if (state.currentIndex >= state.questions.length) {
      state.distanceKm = state.totalDistanceKm || TOTAL_DISTANCE_KM;
      state.status = 'landed';
      return { finished: true, status: 'landed' };
    }
    state.timeLeft = QUESTION_TIME_LIMIT;
    state.awaitingNext = false;
    return { finished: false, currentIndex: state.currentIndex };
  }

  function getTodayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDefaultSaveData() {
    return {
      totalStars: 0,
      lastStarDate: null,
      bestScore: 0,
      flightsCompleted: 0,
      demoSeen: false,
      muted: false
    };
  }

  function loadSaveData(storage) {
    const base = getDefaultSaveData();
    try {
      if (!storage || typeof storage.getItem !== 'function') return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      return { ...base, ...JSON.parse(raw) };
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

  function recordLandingResult(save, state, dateObj) {
    const cur = { ...getDefaultSaveData(), ...(save || {}) };
    const today = getTodayKey(dateObj);
    const alreadyEarnedToday = cur.lastStarDate === today;
    let starEarnedNow = false;

    if (state && state.status === 'landed') {
      cur.flightsCompleted += 1;
      cur.bestScore = Math.max(cur.bestScore || 0, state.score || 0);
      if (!alreadyEarnedToday) {
        cur.totalStars += 1;
        cur.lastStarDate = today;
        starEarnedNow = true;
      }
    }
    return { save: cur, starEarnedNow, alreadyEarnedToday };
  }

  return {
    QUESTION_READ_LIMIT,
    QUESTION_TIME_LIMIT,
    ANSWER_CHECK_LIMIT,
    TOTAL_QUESTIONS,
    TOTAL_DISTANCE_KM,
    MAX_ALTITUDE_FT,
    SAVE_KEY,
    ROUTE,
    LOCATIONS,
    createRandomRoute,
    ASSET_MANIFEST,
    DEFAULT_QUESTIONS,
    createFlightSession,
    getCurrentQuestion,
    calculateFeedPoints,
    submitAnswer,
    tickTimer,
    nextQuestion,
    getTodayKey,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    recordLandingResult
  };
});

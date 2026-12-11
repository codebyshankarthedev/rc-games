# ALCOA+ Audit Rush — Pharma Data Integrity Rules & Architecture

## 1. Overview & Export Mission
**ALCOA+ Audit Rush** is an addictive 2D single-player regulatory inspection & reflex game built for **RC Games**. Pharmaceutical unit operations (Weighing & Dispensing, HPLC Lab, Dissolution, Granulation, Packaging, and QA Archive Vault) continuously stream batch records and analytical outputs along a conveyor belt toward the **US / EU Export Chute**.

As Lead Quality Data Integrity Inspector, you must inspect each incoming record before it reaches the Export Chute:
- **Swipe Right (`→`) / Tap `APPROVE`**: Let compliant records pass to US/EU Export.
- **Swipe Left (`←`) / Tap `QUARANTINE`**: Catch any ALCOA+ data integrity breach before it ships and triggers an **FDA Form 483 Warning**!

---

## 2. Core ALCOA+ Principles Covered
Every record maps cleanly to official **ALCOA+** GMP requirements:
- **A — Attributable**: Who performed the activity and when? (Unique analyst login, verified signature & date).
- **L — Legible**: Data must be readable, clear, and permanently understandable.
- **C — Contemporaneous**: Data must be recorded at the exact time the activity is performed (no delayed entry from memory).
- **O — Original**: The original record or a certified true copy must be retained with full audit traceability.
- **A — Accurate**: Data must truthfully reflect the actual observation/result without bias or spec-fitting.
- **`+` Complete**: All data — including failed runs, repeat injections, and attachments — must be preserved.
- **`+` Consistent**: Dates, timestamps, and chronological audit sequences must align across systems.
- **`+` Enduring**: Records must be stored on durable, non-fading media or validated electronic systems.
- **`+` Available**: Raw data and audit trails must remain retrievable throughout the retention period.

---

## 3. Common Real-World Violations Featured
Players catch realistic anomalies rendered directly on inspectable batch tickets & chromatogram strips:
1. **Recording the result later from memory** (*Contemporaneous*)
2. **Using another analyst's login** (*Attributable*)
3. **Overwriting without traceability** (*Original / Attributable*)
4. **Deleting failed chromatograms** (*Complete / Original*)
5. **Making illegible entries** (*Legible*)
6. **Changing result to meet specification** (*Accurate*)
7. **Missing date and signature** (*Attributable / Complete*)
8. **Inability to retrieve raw data** (*Available / Enduring*)
Plus sequence inconsistencies (*Consistent*), fading thermal balance slips without verified copies (*Enduring*), and **Verified Clean Records** that must be approved quickly without false alarms.

---

## 4. Gameplay Flow, CAPA Bonus & Tactical Boosters
1. **Conveyor Inspection**: Records travel along a 2D animated conveyor belt (`7.5s` in Shift 1 tightening to `4.5s` in Shift 6). As progress exceeds `75%`, export sirens warn of an imminent ship breach.
2. **CAPA Root-Cause Tagging (Bonus Multiplier)**: Whenever you successfully **Quarantine** a violation, the belt briefly slows for **3.2 seconds** and displays **3 ALCOA+ Principle Chips**. Tapping the exact violated principle earns **`+150 × Combo`** bonus points and charges **+25% Inspector Power**.
3. **Compliance Shields (`3` per Shift)**:
   - Letting a **Violation** slip off the belt or clicking **Approve** triggers an **FDA 483 Breach (`-1 Shield`)** and resets Combo.
   - Quarantining a **Clean Record** triggers a **False Alarm (`-1 Shield`)**.
4. **Boosters**:
   - **❄️ Freeze Belt (`F`)**: Halts conveyor movement for **4.5 seconds** for careful inspection.
   - **🔍 Forensic Scan (`S`)**: Highlights the suspicious evidence field directly on the active record.
   - **⚡ Audit Surge (`5× Combo`)**: Doubles all score gains while active!

---

## 5. Plant Shifts, Star Ratings & Controls
- **6 Progressive Unit-Operation Shifts** + **Endless Audit Survival** (unlocks after Shift 3 or 3 total stars).
- **Stars**: `1★` Shift Cleared (`≥ 60%` clean pass), `2★` ≥ `85%` Accuracy with ≤ 1 mistake, `3★` `100%` Zero-Breach Inspection!
- Persistence stored in `localStorage` under `rc_alcoa_rush_save_v1` with Private Browsing protection.

| Input | Action |
| :--- | :--- |
| `Swipe Left` / `←` / `A` / **QUARANTINE** | Reject violated record & trigger CAPA tag |
| `Swipe Right` / `→` / `D` / **APPROVE** | Clear compliant record for US/EU export |
| `1` `2` `3` / Tap **ALCOA+ Chip** | Pinpoint root-cause principle in CAPA mode |
| `F` / **❄️ FREEZE** | Freeze conveyor belt for 4.5s |
| `Q` / **🔍 SCAN** | Highlight key audit field |
| `P` | Pause / Resume |
| `M` | Mute / Unmute Audio |
| `Esc` | Back / Close |

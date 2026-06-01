# URGENT — Claveteo screen overwriting CVEGS we never touched

**From:** Daniela R. (Product Ops)
**To:** Eng on-call
**Priority:** Critical — blocking quotes today

---

Hey,

Hot one. Just got off the phone with the underwriting desk. We're about to send a wrong quote to one of our biggest carriers on a 47-vehicle fleet because the **Claveteo** screen is silently overwriting CVEGS values that the underwriter never touched.

Pasting the issue verbatim from the desk:

> *"I edited the CVEGS on row 1 (a 2018 HIACE the codifier had FAIL'd) — picked the right candidate from the modal, clicked Aplicar. Two other HIACE rows just changed too. They were on different model years. I never opened those modals. Now I don't know which CVEGS in the table the system actually believes I confirmed."*

What we know so far:

1. Repros only on **multi-vehicle fleets that contain duplicate-ish vehicles** (multiple HIACE, multiple NPR, multiple Transit, etc.). On a single-vehicle fleet we've never seen it.
2. Rows that share the **same suggested_cvegs at AI-output time** seem to "lock together" — when the underwriter changes one, the others follow. That's not what should happen.
3. The "Modified" green highlight pops on rows that were never edited. The underwriter sometimes notices, sometimes doesn't.
4. When they DO notice, they manually fix the wrong rows back. But that re-triggers the same behavior in reverse, often overwriting their original fix. We've had quotes go out two cycles wrong before catching it.
5. By the time the layout step runs, half the fleet has the wrong CVEGS. The premium calc is wrong. The carrier kicks it back. Underwriter has to redo from scratch.

There is ALSO a second symptom we've seen — possibly related, possibly not: when the underwriter picks a candidate that has a `modelo` (year), other vehicles in the table have their **modelo / descveh / marca columns** quietly change too. The broker-input columns. Those are sacred — they're what the broker actually sent us. They should not be edited by selecting a candidate on a different row.

---

## To reproduce

The package boots a 6-row test fleet. Already loaded.

1. Open http://localhost:5173.
2. Find row index 0 — *TOYOTA HIACE 2018* (the codifier returned FAIL).
3. Click **"Ver candidatos"** → pick any candidate → click **Aplicar**.
4. Watch the table. Multiple rows light up green. Their CVEGS values change. Their broker-input columns may change.

Expected: only row 0 should change.

Actual: a bunch of unrelated rows change.

---

## What we need

- Fix today. Underwriters are flagging this on every multi-HIACE / multi-NPR / multi-Transit fleet.
- **Don't break legitimate propagation.** When there are *true duplicates* in the fleet (same vehicle repeated — same year, same description), underwriters rely on a single edit fanning out to all of them. They quote 12-row identical-vehicle fleets all day. We don't want them clicking through 12 modals.
- A regression test would be very nice. We've shipped this class of bug back twice already in different forms.

---

## Hint from past incidents

Carlos hit a similar class of bug last quarter on the *backend* correction storage — corrections were keyed too loosely and one underwriter's correction was bleeding into other tickets. He fixed it by tightening the hash. The hash he settled on lives in:

```
services/vehicle-codifier/src/vehicle_codifier/corrections/utils.py
```

I don't know if it's the same root cause, but the failure mode rhymes. Might be worth a look while you're scoping.

---

## What you have

- The Claveteo page and the hook that powers it (frontend).
- The vehicle-codifier service that stores corrections (backend).
- The fixture fleet, which already includes the offending HIACE rows plus a couple of distractors I added so you can verify edge cases.
- 60 minutes.

Ping me when you have something. Recording on, AI log on, please.

— D.

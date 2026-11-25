# Flagship AI Daily Life Planner & Personal Exposure Intelligence

**Platform:** PRANVYRA (प्राणवीरा)  
**Module Name:** Daily Life Planner & Personal Exposure Intelligence  
**Developer:** Badal Kumar Sahu  

---

## 1. Atmospheric Boundary Layer Physics & Diurnal Curves

In Indian cities, ambient PM2.5 concentrations follow a distinct bimodal diurnal curve dictated by nocturnal ground radiation inversion and diurnal solar convection:

```
Particulate
Concentration
      ▲
      │    Morning Inversion Peak
      │         (6 AM - 8:30 AM)
      │              ████                              Evening Commute Surge
      │             █    █                                (5 PM - 8 PM)
      │            █      █                                    ████
      │           █        █                                  █    █
      │          █          █                                █      █
      │         █            █                              █        █
      │        █              █                            █          █
      │       █                █                          █            ████ (Night Inversion)
      │      █                  █                        █
      │     █                    █                      █
      │    █                      ██████████████████████
      │   █                         Midday Clean Window
      │  █                            (12 PM - 3:30 PM)
      └────────────────────────────────────────────────────────────────────────► Time of Day
         00:00      06:00          12:00          18:00         23:59
```

- **05:00 – 08:30 AM (Radiation Inversion Peak):** Ground cooling traps cold vehicular exhaust and biomass smoke within the lowest 50–150 meters. Morning jogging during this window exposes lungs to peak seasonal soot.
- **12:00 – 03:30 PM (Solar Convective Clean Window):** Solar heating drives thermal convection, elevating the atmospheric mixing layer up to 1,200m+. Surface particulate concentrations drop by 35%–55%.
- **05:00 – 08:00 PM (Sunset Collapse & Commute Surge):** Solar cooling collapses the boundary layer as evening traffic surges, trapping tailpipe gases near road level.
- **09:00 PM – Dawn (Nocturnal Stagnation):** Stable boundary layer traps freight truck emissions until the next sunrise.

---

## 2. Dynamic 6-Slot Daily Schedule

PRANVYRA generates tailored guidance across six dynamic daily checkpoints:

1. **06:00 AM — Early Morning Inversion:** Advises indoor yoga and light stretching; cautions against outdoor brisk jogging.
2. **07:00 AM — School & Commute Departure:** Shielding protocols (N95 respirators) for school transit and two-wheeler commuting.
3. **08:30 AM — Work / School Arrival:** Indoor ventilation management; sealing exterior windows facing arterial traffic.
4. **01:00 PM — Midday Solar Clean Window:** Primary window for outdoor errands, walking, and household fresh-air cross-ventilation.
5. **05:00 PM — Evening Commute & Sunset:** Sealing residential windows before sunset; return commute protection.
6. **09:00 PM — Night Rest & Recovery:** Bedroom air purification; strict cessation of indoor combustion coils.

---

## 3. Personal Activity Exposure Intelligence (AirSafe Model)

PRANVYRA implements the physical concentration-time product model adapted from the open-source AirSafe project:

$$E = C \times t \quad (\mu g \cdot h / m^3)$$

Where:
- $C$ = Ambient or micro-environment $PM_{2.5}$ concentration in $\mu g / m^3$.
- $t$ = Activity duration in hours ($minutes / 60$).

### Minute Ventilation ($V_E$) Multiplier
Physical exertion increases respiration rate and tidal volume. To reflect physiological exposure, PRANVYRA applies activity intensity multipliers calibrated to minute-ventilation literature:

| Activity | Minute Ventilation ($V_E$) | Activity Multiplier |
| :--- | :--- | :--- |
| **Resting / Sitting** | ~6 L/min | 1.0x (Baseline) |
| **Walking / Light Transit** | ~13 L/min | 2.2x |
| **Commuting (Two-Wheeler)** | Plume exposure factor | 2.5x |
| **Outdoor Physical Work** | ~17 L/min | 2.8x |
| **Bicycle Commute** | ~21 L/min | 3.5x |
| **Running / Jogging** | ~29 L/min | 4.8x |

$$E_{\text{adjusted}} = E \times \text{Multiplier} \quad (\mu g \cdot h / m^3)$$

### Scientific Framing
PRANVYRA transparently labels this metric as a **physical concentration-time exposure indicator**, never as an internal clinical biological dose or medical diagnosis. It computes direct comparative trade-offs: *"Shifting your 30-minute run from 06:30 AM to 01:30 PM reduces your exposure indicator by 42%."*

---

## 4. Daily Action Tracking Mechanics

Users can track and log daily protection actions:
- **Mark Complete:** Records action execution timestamp locally in browser storage.
- **Skip with Reason:** Allows skipping with context tags (*"Raining"*, *"No indoor gym"*, *"Urgent meeting"*).
- **Reschedule:** Pushes action to the cleaner midday window.
- **Daily Progress Bar:** Shows real-time completion progress across scheduled actions.

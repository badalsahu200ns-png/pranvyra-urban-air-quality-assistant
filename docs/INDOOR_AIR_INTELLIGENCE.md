# Indoor Air Action Engine & Sensor Intelligence

**Platform:** PRANVYRA (प्राणवीरा)  
**Module Name:** Indoor Air Action Engine  
**Subtitle:** *Understand your home, identify likely pollution sources and take practical action.*  
**Developer:** Badal Kumar Sahu  

---

## 1. Standard Measurement Schema

The Indoor Air Action Engine implements a standardized environmental measurement schema calibrated to Indian building science and international indoor air quality (IAQ) benchmarks:

| Parameter | Unit | Scientific Standard Reference |
| :--- | :--- | :--- |
| `co2_ppm` | PPM | ISHRAE Standard 10001:2019 & NBC 2016 Part 8 |
| `pm25_ugm3` | &mu;g/m&sup3; | CPCB National Ambient Air Quality Standard (NAAQS) |
| `pm10_ugm3` | &mu;g/m&sup3; | CPCB NAAQS Coarse Particulate Benchmark |
| `temperature_c` | &deg;C | NBC 2016 Thermal Comfort Zone |
| `relative_humidity_pct` | % | ASHRAE Standard 55 & ISHRAE Healthy Zone |
| `voc_index` | Index (1–500) | Sensirion MOx Gas Index / ISHRAE Chemical Standard |

---

## 2. Room-Check 4-Tier Evaluation Thresholds

Following the Room-Check reference architecture adapted for Indian environmental conditions, parameters are evaluated into four tiers:

| Parameter | GREEN (Optimal) | YELLOW (Moderate) | RED (Action Needed) | UNKNOWN (Unmeasured) |
| :--- | :--- | :--- | :--- | :--- |
| **CO2 (ppm)** | &le; 800 ppm | 801 – 1,000 ppm | > 1,000 ppm | Value `null` / unmeasured |
| **PM2.5 (&mu;g/m&sup3;)** | &le; 30 &mu;g/m&sup3; | 31 – 60 &mu;g/m&sup3; | > 60 &mu;g/m&sup3; | Value `null` / unmeasured |
| **PM10 (&mu;g/m&sup3;)** | &le; 50 &mu;g/m&sup3; | 51 – 100 &mu;g/m&sup3; | > 100 &mu;g/m&sup3; | Value `null` / unmeasured |
| **Temperature (&deg;C)** | 20.0 – 26.0 &deg;C | 16–20 &deg;C / 26–30 &deg;C | < 16 &deg;C / > 30 &deg;C | Value `null` / unmeasured |
| **Relative Humidity (%)**| 40.0 – 60.0 % | 30–40 % / 60–70 % | < 30 % / > 70 % | Value `null` / unmeasured |
| **VOC Index** | &le; 100 | 101 – 250 | > 250 | Value `null` / unmeasured |

### The UNKNOWN Rule (Truthful Science)
Unmeasured parameters are strictly marked as `UNKNOWN`. PRANVYRA never defaults unmeasured rooms or parameters to `GREEN`. An unmonitored room is treated as untested, preventing false comfort.

---

## 3. Multi-Method Input Adapters

1. **Manual Entry:** Direct numeric telemetry inputs with live validation.
2. **CSV File Ingestion:** Drag-and-drop parsing of CSV logs from low-cost environmental monitors (columns: `timestamp, co2, pm25, pm10, temp, humidity, voc`).
3. **Generic HTTP/JSON REST Ingestion:** Direct endpoint `POST /api/indoor-air/sensor-reading` allowing IoT hardware (ESP32, Raspberry Pi, Home Assistant) to stream telemetry.
4. **Photo Assessment:** Upload room images for physical layout risk detection (sliding window gaps, lack of kitchen exhaust hood, heavy curtains acting as dust sinks). Strict Engineering Principle: Photo analysis is labeled `VISUAL OBSERVATION` and never attempts to guess or fabricate chemical or particulate concentrations from photos.

---

## 4. Budget-Aware Practical Solutions

- **Immediate Actions:** Window latch adjustments, ceiling fan speed tuning, sealing interior bedroom doors.
- **Free Solutions First (₹0):** Wet-mopping with microfiber cloths (eliminating up to 88% of resuspended floor dust), solar midday ventilation window (12 PM – 3 PM).
- **Low-Cost (<₹500):** Stick-on silicone door bottom sweeps, nylon velcro window mesh screens.
- **Equipment Solutions:** Mechanical True HEPA (H13) air purifiers (CADR matching room volume), exhaust fans with one-way gravity backdraft louvers.

### Note on Houseplants
While indoor plants (snake plants, money plants, areca palms) contribute to psychological satisfaction, peer-reviewed building science studies confirm they do *not* substitute for mechanical HEPA air filtration for fine PM2.5.

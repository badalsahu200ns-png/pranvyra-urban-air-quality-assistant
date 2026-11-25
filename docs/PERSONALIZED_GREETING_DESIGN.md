# PRANVYRA — Personalized Voice Greetings Design Specification

## 1. Vision & Conversational Philosophy

PRANVYRA is designed to feel like a courteous, intelligent personal clean-air assistant for Indian families. Environmental concerns are personal: they affect family routines, elderly parents, children's school mornings, and outdoor fitness.

To make the interaction warm and culturally attuned without becoming repetitive or intrusive, PRANVYRA implements **Time-Based Personalized Voice Greetings** anchored strictly to **Indian Standard Time (Asia/Kolkata)**.

---

## 2. Indian Standard Time (Asia/Kolkata) Schedule

Greetings strictly use the `Asia/Kolkata` timezone, regardless of server location or client operating system settings.

### 2.1 Exact Minute-Based Boundary Implementation

To avoid off-by-one errors and ambiguity, time is converted into `minute_of_day = (hour * 60) + minute` (range 0 to 1439):

| Time Window | Minute Range | Time Slot | English Salutation | Hindi Salutation |
|---|---|---|---|---|
| **05:00:00 – 12:00:59** | 300 – 720 | Morning | Good morning | सुप्रभात |
| **12:01:00 – 17:00:59** | 721 – 1020 | Afternoon | Good afternoon | शुभ दोपहर |
| **17:01:00 – 22:00:59** | 1021 – 1320 | Evening | Good evening | शुभ संध्या |
| **22:01:00 – 04:59:59** | >1320 or <300 | Night | Good night | शुभ रात्रि |

### 2.2 Boundary Validation Table

| Timestamp (IST) | Minute of Day | Correct Slot | Expected English | Expected Hindi | Verified Test |
|---|---|---|---|---|---|
| `04:59:59 AM` | 299 | Night | Good night | शुभ रात्रि | PASS |
| `05:00:00 AM` | 300 | Morning | Good morning | सुप्रभात | PASS |
| `12:00:59 PM` | 720 | Morning | Good morning | सुप्रभात | PASS |
| `12:01:00 PM` | 721 | Afternoon | Good afternoon | शुभ दोपहर | PASS |
| `05:00:59 PM` | 1020 | Afternoon | Good afternoon | शुभ दोपहर | PASS |
| `05:01:00 PM` | 1021 | Evening | Good evening | शुभ संध्या | PASS |
| `10:00:59 PM` | 1320 | Evening | Good evening | शुभ संध्या | PASS |
| `10:01:00 PM` | 1321 | Night | Good night | शुभ रात्रि | PASS |

---

## 3. Lightweight Preferred Name Personalization

PRANVYRA values user privacy. The application operates under a strict **Zero-Authentication & Zero-Login** architecture.

### 3.1 First-Use Name Prompt
- **Question:** *"What should PRANVYRA call you?"*
- **Example placeholder:** *"e.g., Rahul"*
- **Privacy Notice:** *"Optional first-use personalization. Stored locally in your browser only with your consent. Never sold or transmitted."*
- **Actions:**
  - `Save Name`: Sanitizes and saves the name to browser `localStorage`.
  - `Skip for now`: Dismisses the banner without saving a name.

### 3.2 Strict Validation & Sanitization
- Length: Minimum 1 character, maximum 30 characters.
- Character whitelist: English letters, Devanagari Unicode script (`\u0900-\u097F`), spaces, hyphens, and apostrophes.
- Regex pattern: `/^[a-zA-Z\u0900-\u097F\s'\-]+$/`
- HTML injection protection: Strips `< > & " / \ = ; \`` before processing.
- Neutral Fallback: If no name is provided or if the user deletes their saved name, the system produces a neutral greeting without inventing or assuming a name.

### 3.3 Spoken Phrasing Templates

#### Morning (05:00 – 12:00 IST)
- **Personalized (EN):** `"Good morning, {name}! How can I help you breathe better today?"`
- **Personalized (HI):** `"सुप्रभात, {name}! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे सहायता कर सकता हूँ?"`
- **Neutral (EN):** `"Good morning! How can I help you breathe better today?"`
- **Neutral (HI):** `"सुप्रभात! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे सहायता कर सकता हूँ?"`

#### Afternoon (12:01 – 17:00 IST)
- **Personalized (EN):** `"Good afternoon, {name}! Would you like to check your local air quality and weather?"`
- **Personalized (HI):** `"शुभ दोपहर, {name}! क्या आप अपने क्षेत्र की वायु गुणवत्ता और मौसम की स्थिति देखना चाहेंगे?"`
- **Neutral (EN):** `"Good afternoon! Would you like to check your local air quality and weather?"`
- **Neutral (HI):** `"शुभ दोपहर! क्या आप अपने क्षेत्र की वायु गुणवत्ता और मौसम की स्थिति देखना चाहेंगे?"`

#### Evening (17:01 – 22:00 IST)
- **Personalized (EN):** `"Good evening, {name}! Let me help you plan a cleaner and healthier evening."`
- **Personalized (HI):** `"शुभ संध्या, {name}! आइए शाम के समय प्रदूषण से बचाव और स्वच्छ दिनचर्या की योजना बनाएं।"`
- **Neutral (EN):** `"Good evening! Let me help you plan a cleaner and healthier evening."`
- **Neutral (HI):** `"शुभ संध्या! आइए शाम के समय प्रदूषण से बचाव और स्वच्छ दिनचर्या की योजना बनाएं।"`

#### Night (22:01 – 04:59 IST)
- **Personalized (EN):** `"Good night, {name}! Take care and sleep well with clean indoor air."`
- **Personalized (HI):** `"शुभ रात्रि, {name}! घर के भीतर स्वच्छ हवा में विश्राम करें और सुरक्षित रहें।"`
- **Neutral (EN):** `"Good night! Take care and sleep well with clean indoor air."`
- **Neutral (HI):** `"शुभ रात्रि! घर के भीतर स्वच्छ हवा में विश्राम करें और सुरक्षित रहें।"`

---

## 4. Greeting Trigger & Turn-Taking Architecture

```
User asks question in Voice Modal
              |
              v
Gemini Copilot executes domain tools & generates answer
              |
              v
Voice Engine speaks answer aloud to user
              |
              v
Assistant finishes speaking (audio `onEnd`)
              |
              +---------------------------+
              | 10-Second Delay Countdown |
              +-------------+-------------+
                            |
           +----------------+----------------+
           |                                 |
           v                                 v
User speaks, clicks mic,            10 seconds elapse with
types, mutes, or closes             ZERO user interruptions
           |                                 |
           v                                 v
Greeting CANCELLED                  Check if played in session?
(Polite, non-intrusive)             ├── Yes -> Do nothing
                                    └── No  -> Speak time-based greeting
                                               & mark played in session
```

### 4.1 Execution Sequence
1. The user asks an air-quality question in the voice assistant.
2. The assistant delivers the full, spoken technical response.
3. Once audio output finishes (`speechEngine.speak` `onEnd`), a **10-second timer** begins.
4. **Interruption Detection:** If the user speaks, clicks the microphone, submits a text query, toggles mute, or closes the dialog during this 10-second window, the greeting is immediately **cancelled**.
5. If 10 seconds elapse with no user interruption, PRANVYRA speaks the time-based personalized greeting using the active voice engine.
6. The session marker is recorded in `sessionStorage` (`pranvyra_greeting_session_played = true`).
7. **Rate Limit:** The greeting plays **strictly once per user session**, preventing annoying repetitions on subsequent questions.

---

## 5. Accessible Greeting Settings Modal

Users maintain complete control over their voice experience through the dedicated **Greeting Settings Modal** accessible from the header navigation:

- **Enable/Disable Greetings:** Master toggle to turn spoken greetings on or off.
- **Preferred Name Management:** Live input field to add, edit, or delete the saved preferred name.
- **Language Preference:** Select between `Auto` (matches UI), `English`, or `Hindi`.
- **Volume Slider:** Adjust speech synthesizer output level from 0% to 100%.
- **Live Preview Button:** Immediately speaks the active time-based greeting for instant user feedback.
- **Reset Session Option:** Clears the session lock, allowing the user to experience the greeting again on their next query.
- **Privacy Assurance:** Explicit notice confirming all personalization remains private in the browser.

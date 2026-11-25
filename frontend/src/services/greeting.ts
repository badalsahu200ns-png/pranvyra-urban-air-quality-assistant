/**
 * PRANVYRA Time-Based Voice Greeting Service (Client-Side).
 * 
 * Accurately calculates Indian Standard Time (Asia/Kolkata) using
 * minute-based boundary schedule matching the backend service:
 * - 05:00:00 to 12:00:59 (300-720 mins)  -> morning ("Good morning" / "सुप्रभात")
 * - 12:01:00 to 17:00:59 (721-1020 mins) -> afternoon ("Good afternoon" / "शुभ दोपहर")
 * - 17:01:00 to 22:00:59 (1021-1320 mins)-> evening ("Good evening" / "शुभ संध्या")
 * - 22:01:00 to 04:59:59 (>1320 or <300) -> night ("Good night" / "शुभ रात्रि")
 */

export interface ClientGreeting {
  slot: 'morning' | 'afternoon' | 'evening' | 'night';
  salutation: string;
  salutation_hi: string;
  spoken_text: string;
  spoken_text_hi: string;
  preferred_name: string | null;
  ist_time: string;
  minute_of_day: number;
}

export function getIndianStandardTimeParts(date: Date = new Date()): { hour: number; minute: number; second: number; timeStr: string } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    let hour = 0;
    let minute = 0;
    let second = 0;

    for (const part of parts) {
      if (part.type === 'hour') hour = parseInt(part.value, 10);
      if (part.type === 'minute') minute = parseInt(part.value, 10);
      if (part.type === 'second') second = parseInt(part.value, 10);
    }

    // Handle 24-hour wrap
    if (hour === 24) hour = 0;

    const pad = (n: number) => n.toString().padStart(2, '0');
    return {
      hour,
      minute,
      second,
      timeStr: `${pad(hour)}:${pad(minute)}:${pad(second)} IST`,
    };
  } catch (e) {
    // High-reliability fallback using fixed UTC+5:30 offset
    const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
    const istMs = utcMs + (5.5 * 3600000);
    const istDate = new Date(istMs);
    const hour = istDate.getHours();
    const minute = istDate.getMinutes();
    const second = istDate.getSeconds();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return {
      hour,
      minute,
      second,
      timeStr: `${pad(hour)}:${pad(minute)}:${pad(second)} IST`,
    };
  }
}

export function determineGreetingSlot(minuteOfDay: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (minuteOfDay >= 300 && minuteOfDay <= 720) {
    return 'morning';
  } else if (minuteOfDay >= 721 && minuteOfDay <= 1020) {
    return 'afternoon';
  } else if (minuteOfDay >= 1021 && minuteOfDay <= 1320) {
    return 'evening';
  } else {
    return 'night';
  }
}

export function generateClientGreeting(preferredName?: string | null, testDate?: Date): ClientGreeting {
  const { hour, minute, second, timeStr } = getIndianStandardTimeParts(testDate || new Date());
  const minuteOfDay = hour * 60 + minute;
  const slot = determineGreetingSlot(minuteOfDay);

  const cleanName = preferredName?.trim() || null;

  let salutation = 'Good morning';
  let salutation_hi = 'सुप्रभात';
  let spoken_text = '';
  let spoken_text_hi = '';

  if (slot === 'morning') {
    salutation = 'Good morning';
    salutation_hi = 'सुप्रभात';
    if (cleanName) {
      spoken_text = `Good morning, ${cleanName}! How can I help you breathe better today?`;
      spoken_text_hi = `सुप्रभात, ${cleanName}! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे सहायता कर सकता हूँ?`;
    } else {
      spoken_text = 'Good morning! How can I help you breathe better today?';
      spoken_text_hi = 'सुप्रभात! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे सहायता कर सकता हूँ?';
    }
  } else if (slot === 'afternoon') {
    salutation = 'Good afternoon';
    salutation_hi = 'शुभ दोपहर';
    if (cleanName) {
      spoken_text = `Good afternoon, ${cleanName}! Would you like to check your local air quality and weather?`;
      spoken_text_hi = `शुभ दोपहर, ${cleanName}! क्या आप अपने क्षेत्र की वायु गुणवत्ता और मौसम की स्थिति देखना चाहेंगे?`;
    } else {
      spoken_text = 'Good afternoon! Would you like to check your local air quality and weather?';
      spoken_text_hi = 'शुभ दोपहर! क्या आप अपने क्षेत्र की वायु गुणवत्ता और मौसम की स्थिति देखना चाहेंगे?';
    }
  } else if (slot === 'evening') {
    salutation = 'Good evening';
    salutation_hi = 'शुभ संध्या';
    if (cleanName) {
      spoken_text = `Good evening, ${cleanName}! Let me help you plan a cleaner and healthier evening.`;
      spoken_text_hi = `शुभ संध्या, ${cleanName}! आइए शाम के समय प्रदूषण से बचाव और स्वच्छ दिनचर्या की योजना बनाएं।`;
    } else {
      spoken_text = 'Good evening! Let me help you plan a cleaner and healthier evening.';
      spoken_text_hi = 'शुभ संध्या! आइए शाम के समय प्रदूषण से बचाव और स्वच्छ दिनचर्या की योजना बनाएं।';
    }
  } else {
    salutation = 'Good night';
    salutation_hi = 'शुभ रात्रि';
    if (cleanName) {
      spoken_text = `Good night, ${cleanName}! Take care and sleep well with clean indoor air.`;
      spoken_text_hi = `शुभ रात्रि, ${cleanName}! घर के भीतर स्वच्छ हवा में विश्राम करें और सुरक्षित रहें।`;
    } else {
      spoken_text = 'Good night! Take care and sleep well with clean indoor air.';
      spoken_text_hi = 'शुभ रात्रि! घर के भीतर स्वच्छ हवा में विश्राम करें और सुरक्षित रहें।';
    }
  }

  return {
    slot,
    salutation,
    salutation_hi,
    spoken_text,
    spoken_text_hi,
    preferred_name: cleanName,
    ist_time: timeStr,
    minute_of_day: minuteOfDay,
  };
}

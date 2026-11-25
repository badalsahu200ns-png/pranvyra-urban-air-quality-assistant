export function sanitizePreferredName(name?: string | null): string | null {
  if (name === null || name === undefined) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (trimmed.length > 30) {
    throw new Error('Preferred name must not exceed 30 characters.');
  }
  const pattern = /^[a-zA-Z\u0900-\u097F\s'-]+$/;
  if (!pattern.test(trimmed)) {
    throw new Error('Preferred name contains invalid characters. Use letters and spaces only.');
  }
  return trimmed.replace(/[<>&"/]/g, '');
}

export function getGreetingSlotByMinute(hour: number, minute: number): [string, string, string] {
  const totalMinutes = hour * 60 + minute;
  if (totalMinutes >= 300 && totalMinutes <= 720) {
    return ['morning', 'Good morning', 'सुप्रभात'];
  }
  if (totalMinutes >= 721 && totalMinutes <= 1020) {
    return ['afternoon', 'Good afternoon', 'शुभ दोपहर'];
  }
  if (totalMinutes >= 1021 && totalMinutes <= 1320) {
    return ['evening', 'Good evening', 'शुभ संध्या'];
  }
  return ['night', 'Good night', 'शुभ रात्रि'];
}

export function generatePersonalizedGreeting(
  preferredName?: string | null,
  language = 'en',
  now: Date = new Date()
) {
  const cleanName = sanitizePreferredName(preferredName);
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const istDate = new Date(istMs);
  const hour = istDate.getUTCHours();
  const minute = istDate.getUTCMinutes();
  const second = istDate.getUTCSeconds();
  const pad = (n: number) => String(n).padStart(2, '0');
  const localTimeIst = `${istDate.getUTCFullYear()}-${pad(istDate.getUTCMonth() + 1)}-${pad(istDate.getUTCDate())} ${pad(hour)}:${pad(minute)}:${pad(second)} IST`;

  const [slotId, baseEn, baseHi] = getGreetingSlotByMinute(hour, minute);
  const isHi = ['hi', 'hindi'].includes(language.toLowerCase());

  let textEn: string;
  let textHi: string;

  if (slotId === 'morning') {
    textEn = cleanName
      ? `Good morning, ${cleanName}! How can I help you breathe better today?`
      : 'Good morning! How can I help you breathe better today?';
    textHi = cleanName
      ? `सुप्रभात, ${cleanName}! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे मदद कर सकता हूँ?`
      : 'सुप्रभात! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे मदद कर सकता हूँ?';
  } else if (slotId === 'afternoon') {
    textEn = cleanName
      ? `Good afternoon, ${cleanName}! Would you like to check your local air quality and weather?`
      : 'Good afternoon! Would you like to check your local air quality and weather?';
    textHi = cleanName
      ? `शुभ दोपहर, ${cleanName}! क्या आप अपनी स्थानीय वायु गुणवत्ता और मौसम देखना चाहेंगे?`
      : 'शुभ दोपहर! क्या आप अपनी स्थानीय वायु गुणवत्ता और मौसम देखना चाहेंगे?';
  } else if (slotId === 'evening') {
    textEn = cleanName
      ? `Good evening, ${cleanName}! Let me help you plan a cleaner and healthier evening.`
      : 'Good evening! Let me help you plan a cleaner and healthier evening.';
    textHi = cleanName
      ? `शुभ संध्या, ${cleanName}! आइए आपकी शाम को अधिक स्वच्छ और स्वस्थ बनाने की योजना बनाएं।`
      : 'शुभ संध्या! आइए आपकी शाम को अधिक स्वच्छ और स्वस्थ बनाने की योजना बनाएं।';
  } else {
    textEn = cleanName
      ? `Good night, ${cleanName}! Take care and have a restful night.`
      : 'Good night! Take care and have a restful night.';
    textHi = cleanName
      ? `शुभ रात्रि, ${cleanName}! अपना ख्याल रखें और एक आरामदायक रात बिताएं।`
      : 'शुभ रात्रि! अपना ख्याल रखें और एक आरामदायक रात बिताएं।';
  }

  return {
    slot: slotId,
    salutation: baseEn,
    salutation_hi: baseHi,
    base_greeting_en: baseEn,
    base_greeting_hi: baseHi,
    preferred_name: cleanName,
    spoken_greeting: isHi ? textHi : textEn,
    spoken_text: textEn,
    spoken_text_hi: textHi,
    text_en: textEn,
    text_hi: textHi,
    language: isHi ? 'hi' : 'en',
    timezone: 'Asia/Kolkata',
    local_time_ist: localTimeIst,
    ist_time: localTimeIst,
    hour_ist: hour,
    minute_ist: minute,
    minute_of_day: hour * 60 + minute,
  };
}

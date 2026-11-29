import React, { useState, useEffect } from 'react';
import { Clock as ClockIcon, Sun, Moon, Wind, AlertCircle, ShieldCheck } from 'lucide-react';
import { Language } from '../../types';

interface IstClockProps {
  language: Language;
}

export const IstClock: React.FC<IstClockProps> = ({ language }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format explicitly in Indian Standard Time (IST / Asia/Kolkata)
  const istDateString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istDateString);

  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const seconds = istDate.getSeconds();

  // Analog clock hand angles
  const secondDeg = (seconds / 60) * 360;
  const minuteDeg = ((minutes + seconds / 60) / 60) * 360;
  const hourDeg = (((hours % 12) + minutes / 60) / 12) * 360;

  // Digital format
  const displayHours12 = hours % 12 === 0 ? 12 : hours % 12;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const padZero = (n: number) => n.toString().padStart(2, '0');
  const digitalTimeStr = `${padZero(displayHours12)}:${padZero(minutes)}:${padZero(seconds)} ${ampm}`;

  // Atmospheric diurnal cycle assessment
  let atmosphericPhase = {
    titleEn: 'Normal Atmospheric Dispersion',
    titleHi: 'सामान्य वायुमंडलीय फैलाव',
    descEn: 'Stable convective conditions.',
    descHi: 'स्थिर संवहनीय स्थिति।',
    badgeClass: 'ui-badge-good',
    icon: ShieldCheck,
  };

  const hourDecimal = hours + minutes / 60;
  if (hourDecimal >= 6.0 && hourDecimal < 8.75) {
    atmosphericPhase = {
      titleEn: 'Morning Surface Thermal Inversion',
      titleHi: 'सुबह का थर्मल इन्वर्जन पीक',
      descEn: 'Cold ground traps toxic PM2.5 in family breathing zone. Keep windows closed.',
      descHi: 'ठंडी जमीन जहरीले PM2.5 को फंसाती है। खिड़कियां बंद रखें।',
      badgeClass: 'ui-badge-warn',
      icon: AlertCircle,
    };
  } else if (hourDecimal >= 12.5 && hourDecimal < 15.5) {
    atmosphericPhase = {
      titleEn: 'Optimal Ventilation Window',
      titleHi: 'उत्कृष्ट वेंटिलेशन समय',
      descEn: 'Solar heating lifts boundary layer. Safest window for room air exchange.',
      descHi: 'सौर ताप परत को ऊपर उठाता है। कमरों में ताजी हवा लाने का सबसे सुरक्षित समय।',
      badgeClass: 'ui-badge-good',
      icon: Sun,
    };
  } else if (hourDecimal >= 18.0 && hourDecimal < 21.0) {
    atmosphericPhase = {
      titleEn: 'Evening Commute Inversion & Rush',
      titleHi: 'शाम का पीक प्रदूषण समय',
      descEn: 'Heavy vehicular exhaust meets cooling night boundary layer.',
      descHi: 'भारी वाहनों का धुआं और रात की ठंडी हवा मिलकर प्रदूषण बढ़ाती है।',
      badgeClass: 'ui-badge-warn',
      icon: Wind,
    };
  } else if (hours >= 21 || hours < 6) {
    atmosphericPhase = {
      titleEn: 'Nighttime Boundary Stagnation',
      titleHi: 'रात्रि वायुमंडलीय ठहराव',
      descEn: 'Minimal vertical dispersion. Rely on indoor filtration.',
      descHi: 'ऊर्ध्वाधर फैलाव न्यूनतम। इनडोर शुद्धिकरण पर निर्भर रहें।',
      badgeClass: 'ui-badge-info',
      icon: Moon,
    };
  }

  const PhaseIcon = atmosphericPhase.icon;

  return (
    <div className="bg-surface/90 border border-token rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
      {/* Clock Visuals: Analog + Digital side by side */}
      <div className="flex items-center gap-3.5">
        {/* Analog SVG Clock */}
        <div className="relative w-14 h-14 shrink-0 rounded-full bg-surface-secondary border-2 border-brand/40 shadow-inner flex items-center justify-center">
          <svg className="w-full h-full p-1" viewBox="0 0 100 100" aria-hidden="true">
            {/* Clock Face Hour Marks */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="50"
                y1="10"
                x2="50"
                y2="14"
                stroke="var(--ink-secondary)"
                strokeWidth="2"
                strokeLinecap="round"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            {/* Center Pivot */}
            <circle cx="50" cy="50" r="3" fill="var(--brand)" />
            {/* Hour Hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="28"
              stroke="var(--ink)"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${hourDeg} 50 50)`}
            />
            {/* Minute Hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="18"
              stroke="var(--ink-secondary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              transform={`rotate(${minuteDeg} 50 50)`}
            />
            {/* Second Hand */}
            <line
              x1="50"
              y1="54"
              x2="50"
              y2="14"
              stroke="#EF4444"
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${secondDeg} 50 50)`}
            />
          </svg>
        </div>

        {/* Digital Time & Timezone */}
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-ink-muted text-[11px] font-semibold tracking-wider uppercase">
            <ClockIcon className="w-3.5 h-3.5 text-brand" />
            <span>IST (UTC+5:30)</span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-black text-ink tracking-tight">
            {digitalTimeStr}
          </div>
        </div>
      </div>

      {/* Atmospheric Diurnal Context Tag */}
      <div className="w-full sm:w-auto flex items-center sm:items-end flex-col text-left sm:text-right border-t sm:border-t-0 sm:border-l border-token pt-2 sm:pt-0 sm:pl-4">
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${atmosphericPhase.badgeClass}`}>
          <PhaseIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{language === 'hi' ? atmosphericPhase.titleHi : atmosphericPhase.titleEn}</span>
        </div>
        <p className="text-[11px] text-ink-secondary mt-1 max-w-xs leading-tight">
          {language === 'hi' ? atmosphericPhase.descHi : atmosphericPhase.descEn}
        </p>
      </div>
    </div>
  );
};

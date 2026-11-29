import React from 'react';
import { EyeOff, CloudFog, AlertTriangle, ShieldAlert, Wind, Thermometer } from 'lucide-react';
import { AirQualityCurrentResponse, Language } from '../../types';

interface EnvironmentalAlertsBannerProps {
  currentData: AirQualityCurrentResponse | null;
  language: Language;
}

export const EnvironmentalAlertsBanner: React.FC<EnvironmentalAlertsBannerProps> = ({
  currentData,
  language,
}) => {
  const isHi = language === 'hi';
  const weather = currentData?.weather;
  const aqi = currentData?.aqi;

  if (!weather && !aqi) return null;

  const humidity = weather?.relative_humidity ?? 0;
  const temp = weather?.temperature_c ?? 25;
  const wind = weather?.wind_speed_kmh ?? 10;
  const condition = (weather?.weather_condition || '').toLowerCase();
  const weatherCode = weather?.weather_code ?? 0;
  const visibility = weather?.visibility_m;

  // Evidence-based Fog / Visibility conditions (threshold < 1,000m):
  // Weather code 45: Fog; 48: Depositing rime fog.
  const isLowVisibility = typeof visibility === 'number' && visibility < 1000;
  const isWeatherReportedFog = weatherCode === 45 || weatherCode === 48 || condition.includes('fog') || isLowVisibility;
  const isPotentialInversion = humidity >= 85 && temp <= 22 && wind <= 6;
  const isHazardousAqi = typeof aqi === 'number' && aqi >= 301;
  const isSevereAqi = typeof aqi === 'number' && aqi >= 201 && aqi <= 300;

  const alerts: Array<{
    id: string;
    type: 'fog' | 'inversion' | 'aqi';
    title: string;
    message: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    cardClass: string;
  }> = [];

  if (isWeatherReportedFog) {
    alerts.push({
      id: 'fog-alert',
      type: 'fog',
      title: isHi ? 'कम दृश्यता एवं घना कोहरा अलर्ट (< 1,000 मी)' : 'Low Visibility & Dense Fog Alert (< 1,000m)',
      message: isHi
        ? 'आस-पास के वायुमंडल में कोहरे के कारण दृश्यता कम है। सतह स्तर पर PM2.5 कण रुके हुए हैं। यात्रा करते समय हेडलाइट्स का उपयोग करें और N95 मास्क पहनें।'
        : 'Dense fog detected in current atmospheric observation. Cold surface moisture traps particulate matter at ground level. Use low-beam transit lights and N95 respirators.',
      badge: isHi ? 'सत्यापित मौसम अवलोकन' : 'Observed Weather',
      icon: CloudFog,
      cardClass: 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100',
    });
  } else if (isPotentialInversion) {
    alerts.push({
      id: 'inversion-alert',
      type: 'inversion',
      title: isHi ? 'संभावित सतही थर्मल इन्वर्जन (खराब फैलाव)' : 'Surface Thermal Inversion Risk (Poor Dispersion)',
      message: isHi
        ? 'उच्च आर्द्रता (>85%), शांत हवा (<6 किमी/घंटा) एवं कम तापमान के कारण प्रदूषक जमीन के पास फंस सकते हैं। गहन बाहरी व्यायाम से बचें।'
        : 'High humidity (>85%), calm wind (<6 km/h), and cool surface temperatures may restrict vertical pollutant dispersion. Postpone heavy outdoor exertion.',
      badge: isHi ? 'मौसम सूचकांक' : 'Dispersion Index',
      icon: Wind,
      cardClass: 'border-blue-500/40 bg-blue-500/10 text-blue-900 dark:text-blue-100',
    });
  }

  if (isHazardousAqi) {
    alerts.push({
      id: 'severe-aqi-alert',
      type: 'aqi',
      title: isHi ? 'गंभीर / आपातकालीन वायु गुणवत्ता चेतावनी' : 'Severe Environmental Alert: Hazardous Air',
      message: isHi
        ? 'वर्तमान CPCB NAQI 300 से ऊपर है। स्वस्थ व्यक्तियों में भी श्वसन संबंधी समस्याएं हो सकती हैं। खिड़कियां सील रखें और इनडोर प्यूरीफायर चालू करें।'
        : 'Authoritative CPCB NAQI exceeds 300. Poses respiratory risk even to healthy individuals. Keep indoor spaces sealed and avoid outdoor sports.',
      badge: isHi ? 'CPCB NAQI आपातकालीन' : 'Emergency Tier',
      icon: ShieldAlert,
      cardClass: 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-100',
    });
  }

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-3">
      {alerts.map((alert) => {
        const Icon = alert.icon;
        return (
          <div
            key={alert.id}
            className={`border rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm ${alert.cardClass}`}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-surface/60 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold">{alert.title}</h4>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-surface/80 border border-current">
                    {alert.badge}
                  </span>
                </div>
                <p className="text-xs opacity-90 leading-relaxed">{alert.message}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

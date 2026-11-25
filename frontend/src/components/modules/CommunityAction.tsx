import React, { useState, useEffect } from 'react';
import {
  Users,
  AlertTriangle,
  Flame,
  Send,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  Camera,
  MapPin,
  MessageSquare,
  ShieldCheck,
  RefreshCw,
  FileText
} from 'lucide-react';
import { CommunityReport, Language, RwaAdvisoryResponse } from '../../types';
import {
  postCommunityReport,
  fetchCommunityReports,
  generateRwaAdvisory
} from '../../services/api';
import { translations } from '../../i18n/translations';

interface CommunityActionProps {
  language: Language;
  currentCity: string;
  currentAqi: number | null;
}

export const CommunityAction: React.FC<CommunityActionProps> = ({
  language,
  currentCity,
  currentAqi,
}) => {
  const t = translations[language];

  // Report Form state
  const [locality, setLocality] = useState('Chandrasekharpur');
  const [hazardType, setHazardType] = useState('waste_burning');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccessId, setReportSuccessId] = useState<string | null>(null);

  // Community Reports Feed
  const [reports, setReports] = useState<CommunityReport[]>([]);

  // RWA Advisory State
  const [rwaName, setRwaName] = useState('Green Enclave Residents Welfare Association');
  const [primaryConcern, setPrimaryConcern] = useState('Morning dry leaf burning & construction dust');
  const [advisoryResult, setAdvisoryResult] = useState<RwaAdvisoryResponse | null>(null);
  const [isGeneratingAdvisory, setIsGeneratingAdvisory] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    loadReports();
    if (currentAqi !== null) {
      handleGenerateAdvisory();
    } else {
      setAdvisoryResult(null);
    }
  }, [currentCity, currentAqi]);

  const loadReports = () => {
    fetchCommunityReports(currentCity).then(setReports).catch(console.warn);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmittingReport(true);
    try {
      const res = await postCommunityReport({
        city: currentCity,
        locality,
        hazard_type: hazardType,
        description,
        photo_base64: photoPreview || undefined,
      });

      setReportSuccessId(res.report_id);
      setDescription('');
      setPhotoPreview(null);
      loadReports();
    } catch (e) {
      console.error('Report submission failed', e);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleGenerateAdvisory = async () => {
    if (currentAqi === null) return;
    setIsGeneratingAdvisory(true);
    try {
      const res = await generateRwaAdvisory({
        rwa_name: rwaName,
        locality,
        city: currentCity,
        aqi: currentAqi,
        category: currentAqi > 200 ? 'Poor' : 'Moderate',
        primary_concern: primaryConcern,
        language,
      });
      setAdvisoryResult(res);
    } catch (e) {
      console.error('Failed to generate advisory', e);
    } finally {
      setIsGeneratingAdvisory(false);
    }
  };

  const handleCopyWhatsApp = () => {
    if (advisoryResult) {
      navigator.clipboard.writeText(advisoryResult.whatsapp_message);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title Header */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <h2 className="text-2xl font-black text-white flex items-center gap-2.5">
          <Users className="w-6 h-6 text-emerald-400" />
          {t.community.title}
        </h2>
        <p className="text-sm text-slate-300 mt-1 max-w-2xl">
          {t.community.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Civic Reporting Column */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            {t.community.reportTitle}
          </h3>

          <form onSubmit={handleReportSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {t.community.localityLabel}
              </label>
              <input
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {t.community.hazardTypeLabel}
              </label>
              <select
                value={hazardType}
                onChange={(e) => setHazardType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
              >
                <option value="waste_burning">{t.community.wasteBurning}</option>
                <option value="industrial_smoke">{t.community.industrialSmoke}</option>
                <option value="road_dust_hotspot">{t.community.dustHotspot}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {t.community.descriptionLabel}
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specific landmarks, time observed, or smoke intensity..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
              />
            </div>

            {/* Photo Upload Attachment */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                {t.community.photoLabel}
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
              />
              {photoPreview && (
                <div className="mt-2 relative w-32 h-20 rounded-lg overflow-hidden border border-slate-700">
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 text-[10px]"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {reportSuccessId && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Report registered: <strong>{reportSuccessId}</strong> (Flagged as UNVERIFIED).
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingReport}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold tracking-wide transition flex items-center justify-center gap-2"
            >
              {isSubmittingReport ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{t.community.submitReportBtn}</span>
            </button>

            <p className="text-[10px] text-slate-500 italic">
              Notice: Citizen reports are marked UNVERIFIED until validated. Reports are not automatically forwarded to police or municipality without formal civic integration.
            </p>
          </form>

          {/* Community Reports Stream */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t.community.reportsFeedTitle} ({currentCity})
            </h4>

            <div className="space-y-2">
              {reports.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                  {language === 'hi'
                    ? `${currentCity} के लिए अभी तक कोई नागरिक रिपोर्ट दर्ज नहीं हुई है।`
                    : `No community reports submitted yet for ${currentCity}.`}
                </div>
              ) : (
                reports.map((rep) => (
                <div
                  key={rep.report_id}
                  className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{rep.locality}</span>
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px]">{rep.description}</p>
                  <span className="text-[10px] text-slate-500 block">{rep.timestamp}</span>
                </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RWA WhatsApp Advisory Generator Column */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            {t.community.rwaTitle}
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {t.community.rwaNameLabel}
              </label>
              <input
                type="text"
                value={rwaName}
                onChange={(e) => setRwaName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {t.community.primaryConcernLabel}
              </label>
              <input
                type="text"
                value={primaryConcern}
                onChange={(e) => setPrimaryConcern(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateAdvisory}
              disabled={isGeneratingAdvisory || currentAqi === null}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-white font-bold tracking-wide transition flex items-center justify-center gap-2"
            >
              {isGeneratingAdvisory ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
              <span>{t.community.generateAdvisoryBtn}</span>
            </button>
            {currentAqi === null && (
              <p className="text-[11px] text-amber-300">
                {language === 'hi'
                  ? `${currentCity} के लिए लाइव AQI उपलब्ध नहीं होने के कारण बुलेटिन जनरेट नहीं हो सकता।`
                  : `Live AQI is currently unavailable for ${currentCity}; bulletin generation waits for valid telemetry.`}
              </p>
            )}
          </div>

          {/* Generated WhatsApp Bulletin Preview */}
          {advisoryResult && (
            <div className="space-y-4 pt-2">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-emerald-300 space-y-2 whitespace-pre-wrap">
                {advisoryResult.whatsapp_message}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-2 transition"
                >
                  {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{isCopied ? t.common.copied : t.common.copy}</span>
                </button>
              </div>

              {/* Checklist */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  {t.community.checklistTitle}
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {advisoryResult.action_checklist.map((chk, cIdx) => (
                    <li key={cIdx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>{chk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

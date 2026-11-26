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
      <div className="ui-card sm:p-8 shadow-xl">
        <h2 className="text-2xl font-black text-ink flex items-center gap-2.5">
          <Users className="w-6 h-6 text-brand shrink-0" />
          {t.community.title}
        </h2>
        <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
          {t.community.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Civic Reporting Column */}
        <div className="ui-card p-6 space-y-4">
          <h3 className="text-base font-bold text-ink flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--status-warn-fg)] shrink-0" />
            {t.community.reportTitle}
          </h3>

          <form onSubmit={handleReportSubmit} className="space-y-4 text-xs">
            <div>
              <label htmlFor="community-locality" className="block font-semibold text-ink mb-1">
                {t.community.localityLabel}
              </label>
              <input
                id="community-locality"
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="community-hazard-type" className="block font-semibold text-ink mb-1">
                {t.community.hazardTypeLabel}
              </label>
              <select
                id="community-hazard-type"
                value={hazardType}
                onChange={(e) => setHazardType(e.target.value)}
                className="ui-input"
              >
                <option value="waste_burning">{t.community.wasteBurning}</option>
                <option value="industrial_smoke">{t.community.industrialSmoke}</option>
                <option value="road_dust_hotspot">{t.community.dustHotspot}</option>
              </select>
            </div>

            <div>
              <label htmlFor="community-description" className="block font-semibold text-ink mb-1">
                {t.community.descriptionLabel}
              </label>
              <textarea
                id="community-description"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specific landmarks, time observed, or smoke intensity..."
                className="ui-input"
              />
            </div>

            {/* Photo Upload Attachment */}
            <div>
              <label htmlFor="community-photo" className="block font-semibold text-ink mb-1 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-brand" />
                {t.community.photoLabel}
              </label>
              <input
                id="community-photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="text-xs text-ink-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-token file:text-xs file:font-semibold file:bg-surface-secondary file:text-ink hover:file:bg-surface-hover cursor-pointer"
              />
              {photoPreview && (
                <div className="mt-2 relative w-32 h-20 rounded-lg overflow-hidden border border-token">
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setPhotoPreview(null)}
                    className="absolute top-1 right-1 bg-surface text-ink border border-token rounded-full p-0.5 text-[10px]"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {reportSuccessId && (
              <div role="status" className="p-3 ui-badge-good rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Report registered: <strong>{reportSuccessId}</strong> (Flagged as UNVERIFIED).
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingReport}
              className="w-full py-2.5 rounded-xl bg-accent hover:opacity-90 text-accent-fg font-bold tracking-wide transition flex items-center justify-center gap-2 shadow-sm"
            >
              {isSubmittingReport ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{t.community.submitReportBtn}</span>
            </button>

            <p className="text-xs text-ink-secondary italic">
              Notice: Citizen reports are marked UNVERIFIED until validated. Reports are not automatically forwarded to police or municipality without formal civic integration.
            </p>
          </form>

          {/* Community Reports Stream */}
          <div className="pt-4 border-t border-token space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              {t.community.reportsFeedTitle} ({currentCity})
            </h4>

            <div className="space-y-2">
              {reports.length === 0 ? (
                <div className="ui-card-secondary p-4 text-xs text-ink-secondary">
                  {language === 'hi'
                    ? `${currentCity} के लिए अभी तक कोई नागरिक रिपोर्ट दर्ज नहीं हुई है।`
                    : `No community reports submitted yet for ${currentCity}.`}
                </div>
              ) : (
                reports.map((rep) => (
                <div
                  key={rep.report_id}
                  className="ui-card-secondary p-3 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-ink">{rep.locality}</span>
                    <span className="ui-badge-warn text-[11px] font-bold px-2 py-0.5 rounded">
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-ink-secondary text-xs">{rep.description}</p>
                  <span className="text-[11px] text-ink-secondary block">{rep.timestamp}</span>
                </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RWA WhatsApp Advisory Generator Column */}
        <div className="ui-card p-6 space-y-4">
          <h3 className="text-base font-bold text-ink flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-brand shrink-0" />
            {t.community.rwaTitle}
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="community-rwa-name" className="block font-semibold text-ink mb-1">
                {t.community.rwaNameLabel}
              </label>
              <input
                id="community-rwa-name"
                type="text"
                value={rwaName}
                onChange={(e) => setRwaName(e.target.value)}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="community-primary-concern" className="block font-semibold text-ink mb-1">
                {t.community.primaryConcernLabel}
              </label>
              <input
                id="community-primary-concern"
                type="text"
                value={primaryConcern}
                onChange={(e) => setPrimaryConcern(e.target.value)}
                className="ui-input"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateAdvisory}
              disabled={isGeneratingAdvisory || currentAqi === null}
              className="w-full ui-btn-primary tracking-wide py-2.5"
            >
              {isGeneratingAdvisory ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
              <span>{t.community.generateAdvisoryBtn}</span>
            </button>
            {currentAqi === null && (
              <p className="text-xs text-[var(--status-warn-fg)]">
                {language === 'hi'
                  ? `${currentCity} के लिए लाइव AQI उपलब्ध नहीं होने के कारण बुलेटिन जनरेट नहीं हो सकता।`
                  : `Live AQI is currently unavailable for ${currentCity}; bulletin generation waits for valid telemetry.`}
              </p>
            )}
          </div>

          {/* Generated WhatsApp Bulletin Preview */}
          {advisoryResult && (
            <div className="space-y-4 pt-2">
              <div className="bg-surface-secondary border border-token rounded-xl p-4 text-xs font-mono text-ink space-y-2 whitespace-pre-wrap">
                {advisoryResult.whatsapp_message}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="ui-btn-secondary text-xs"
                >
                  {isCopied ? <Check className="w-4 h-4 text-brand" /> : <Copy className="w-4 h-4" />}
                  <span>{isCopied ? t.common.copied : t.common.copy}</span>
                </button>
              </div>

              {/* Checklist */}
              <div className="ui-card-secondary p-4 space-y-2">
                <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
                  {t.community.checklistTitle}
                </h4>
                <ul className="space-y-1.5 text-xs text-ink-secondary">
                  {advisoryResult.action_checklist.map((chk, cIdx) => (
                    <li key={cIdx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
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

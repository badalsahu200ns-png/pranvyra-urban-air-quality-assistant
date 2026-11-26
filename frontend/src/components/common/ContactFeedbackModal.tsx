import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, ExternalLink, Send, CheckCircle2, AlertCircle, RefreshCw, User, Phone, Tag } from 'lucide-react';
import { submitContactFeedback } from '../../services/api';
import { FeedbackSubmission } from '../../types';

interface ContactFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'hi';
}

const CATEGORIES = [
  'General Feedback',
  'Bug Report',
  'Feature Request',
  'Safety Concern',
  'Collaboration',
  'Other',
];

export const ContactFeedbackModal: React.FC<ContactFeedbackModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('General Feedback');
  const [message, setMessage] = useState('');

  const [wordCount, setWordCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus trap / auto-focus
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setErrorMessage(null);
    }
  }, [isOpen]);

  // Live word counter logic
  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    const words = text.trim() ? text.trim().split(/\s+/) : [];
    
    // Prevent typing beyond 1,000 words
    if (words.length > 1000) {
      setErrorMessage(language === 'hi' ? 'अधिकतम सीमा 1,000 शब्द है।' : 'Maximum limit is 1,000 words.');
      return;
    }

    setErrorMessage(null);
    setMessage(text);
    setWordCount(words.length);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedUser = username.trim();
    const trimmedEmail = email.trim();
    const trimmedMsg = message.trim();
    const words = trimmedMsg ? trimmedMsg.split(/\s+/) : [];

    if (!trimmedUser) {
      setErrorMessage(language === 'hi' ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your name.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setErrorMessage(language === 'hi' ? 'कृपया वैध ईमेल दर्ज करें।' : 'Please enter a valid email address.');
      return;
    }

    if (!trimmedMsg) {
      setErrorMessage(language === 'hi' ? 'कृपया फीडबैक संदेश लिखें।' : 'Feedback message cannot be empty.');
      return;
    }

    if (words.length > 1000) {
      setErrorMessage(
        language === 'hi'
          ? `संदेश 1,000 शब्दों से अधिक है (वर्तमान: ${words.length})।`
          : `Message exceeds 1,000 words (Current: ${words.length}).`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: FeedbackSubmission = {
        username: trimmedUser,
        email: trimmedEmail,
        phone: phone.trim() || undefined,
        category,
        message: trimmedMsg,
      };

      const res = await submitContactFeedback(payload);

      // Success: set ref ID, prevent duplicate submit, clear form only on success
      setReferenceId(res.reference_id);
      setUsername('');
      setEmail('');
      setPhone('');
      setMessage('');
      setWordCount(0);
    } catch (err: any) {
      // Failure: preserve entered content, show retry option, do NOT report false success
      setErrorMessage(err.message || 'Delivery failed. Your content has been preserved. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-surface border border-token rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-ink"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-token bg-surface-secondary">
          <div>
            <h2 id="contact-modal-title" className="text-xl font-bold tracking-wide text-ink flex items-center gap-2">
              <Mail className="w-5 h-5 text-brand" />
              CONTACT & FEEDBACK
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Connect with the creator or share your experience with PRANVYRA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface-hover transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Creator Information Card */}
          <div className="ui-card-secondary">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand mb-2.5">
              {language === 'hi' ? 'निर्माता का परिचय' : 'Creator Information'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-ink-secondary block text-xs">{language === 'hi' ? 'नाम:' : 'Name:'}</span>
                <span className="font-semibold text-ink">Badal Kumar Sahu</span>
              </div>

              <div>
                <span className="text-ink-secondary block text-xs">{language === 'hi' ? 'ईमेल गंतव्य:' : 'Email Destination:'}</span>
                <a
                  href="mailto:badalsahu200ns@gmail.com"
                  className="font-medium text-brand hover:underline flex items-center gap-1 break-all"
                >
                  badalsahu200ns@gmail.com
                </a>
              </div>

              <div>
                <span className="text-ink-secondary block text-xs">{language === 'hi' ? 'पोर्टफोलियो:' : 'Portfolio:'}</span>
                <a
                  href="https://badalsahu200ns-png.github.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand hover:underline inline-flex items-center gap-1 font-medium break-all"
                >
                  badalsahu200ns-png.github.io
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>

              <div>
                <span className="text-ink-secondary block text-xs">{language === 'hi' ? 'लिंक्डइन:' : 'LinkedIn:'}</span>
                <a
                  href="https://linkedin.com/in/badalsahu200ns"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand hover:underline inline-flex items-center gap-1 font-medium break-all"
                >
                  linkedin.com/in/badalsahu200ns
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          {/* Success State */}
          {referenceId ? (
            <div role="status" className="rounded-xl p-6 text-center space-y-3 ui-badge-good">
              <CheckCircle2 className="w-12 h-12 mx-auto animate-bounce" />
              <h3 className="text-lg font-bold text-ink">
                {language === 'hi' ? 'फीडबैक सफलतापूर्वक दर्ज हुआ!' : 'Feedback Delivered Successfully!'}
              </h3>
              <p className="text-sm text-ink-secondary">
                {language === 'hi'
                  ? 'आपका फीडबैक इस सत्र की स्थानीय कतार (in-memory feedback queue) में दर्ज कर लिया गया है। ईमेल रिले सक्रिय नहीं है; कृपया सीधे संपर्क के लिए मेल विकल्प का उपयोग करें।'
                  : 'Your submission has been recorded in this session’s feedback queue. Automated email delivery is not configured on this server; please use the direct email link for external correspondence.'}
              </p>
              <div className="bg-surface py-2 px-4 rounded-lg inline-block border border-token">
                <span className="text-xs text-ink-secondary block uppercase font-mono">Reference ID</span>
                <span className="font-mono text-brand font-bold tracking-widest text-base">
                  {referenceId}
                </span>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setReferenceId(null)}
                  className="mt-2 text-xs text-ink-secondary hover:text-ink underline"
                >
                  {language === 'hi' ? 'अन्य संदेश भेजें' : 'Send another feedback'}
                </button>
              </div>
            </div>
          ) : (
            /* Feedback Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div role="alert" className="ui-badge-danger rounded-lg p-3 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Username */}
                <div>
                  <label htmlFor="contact-username" className="block text-xs font-semibold text-ink mb-1 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-brand" />
                    Username <span className="text-[var(--status-danger-fg)]">*</span>
                  </label>
                  <input
                    id="contact-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Pooja Sharma"
                    className="ui-input"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-ink mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-brand" />
                    Email Address <span className="text-[var(--status-danger-fg)]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. pooja@example.com"
                    className="ui-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phone Number */}
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-ink mb-1 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-ink-secondary" />
                    Phone Number <span className="text-ink-muted text-[11px]">(Optional)</span>
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="ui-input"
                  />
                </div>

                {/* Category */}
                <div>
                  <label htmlFor="contact-category" className="block text-xs font-semibold text-ink mb-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-brand" />
                    Category <span className="text-[var(--status-danger-fg)]">*</span>
                  </label>
                  <select
                    id="contact-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="ui-input"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Message Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="contact-message" className="text-xs font-semibold text-ink flex items-center gap-1">
                    Feedback Message <span className="text-[var(--status-danger-fg)]">*</span>
                  </label>
                  {/* Live Word Counter */}
                  <span
                    className={`text-xs font-mono font-medium ${
                      wordCount > 950 ? 'text-[var(--status-warn-fg)]' : 'text-ink-secondary'
                    }`}
                  >
                    {wordCount} / 1000 words
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  ref={textareaRef}
                  required
                  rows={5}
                  value={message}
                  onChange={handleMessageChange}
                  placeholder={
                    language === 'hi'
                      ? 'अपने सुझाव, समस्या या विचार यहाँ लिखें...'
                      : 'Share your feedback, bug report, or clean-air suggestions...'
                  }
                  className="ui-input resize-y"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="ui-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || wordCount > 1000}
                  className="ui-btn-primary px-6 py-2.5 tracking-wide"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      SEND FEEDBACK
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

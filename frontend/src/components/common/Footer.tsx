import React from 'react';
import { Mail, ExternalLink, ShieldCheck, Heart } from 'lucide-react';
import { Logo } from './Logo';
import { Language } from '../../types';

interface FooterProps {
  language: Language;
  onOpenContact: () => void;
}

export const Footer: React.FC<FooterProps> = ({ language, onOpenContact }) => {
  return (
    <footer className="w-full bg-[#080E21] border-t border-slate-800 text-slate-400 py-10 px-4 sm:px-6 lg:px-8 mt-16">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Col 1: Brand & Tagline */}
        <div className="md:col-span-2 space-y-3">
          <Logo size="md" showTagline={true} />
          <p className="text-xs text-slate-400 max-w-md leading-relaxed">
            India's Personal & Community Clean-Air Intelligence Platform. Built to protect families, commuters, schools, and Resident Welfare Associations (RWAs) from urban air pollution through genuine environmental data, tailored routines, and conversational GenAI.
          </p>
          <div className="flex items-center gap-2 text-xs text-emerald-400 pt-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Adheres to Central Pollution Control Board (CPCB) NAQI Guidelines</span>
          </div>
        </div>

        {/* Col 2: Creator Profile */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            {language === 'hi' ? 'निर्माता' : 'Platform Creator'}
          </h4>
          <p className="text-sm font-semibold text-white">Badal Kumar Sahu</p>
          <p className="text-xs text-slate-400">PromptWars Virtual — Challenge 06</p>
          <div className="space-y-1.5 pt-1 text-xs">
            <a
              href="mailto:badalsahu200ns@gmail.com"
              className="text-emerald-400 hover:underline flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              badalsahu200ns@gmail.com
            </a>
            <a
              href="https://badalsahu200ns-png.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              badalsahu200ns-png.github.io
            </a>
            <a
              href="https://linkedin.com/in/badalsahu200ns"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              linkedin.com/in/badalsahu200ns
            </a>
          </div>
        </div>

        {/* Col 3: Quick Links & Contact Trigger */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            {language === 'hi' ? 'सहायता एवं संपर्क' : 'Support & Contact'}
          </h4>
          <p className="text-xs text-slate-400">
            {language === 'hi'
              ? 'सुझाव, बग रिपोर्ट या सहयोग के लिए संपर्क करें।'
              : 'Submit suggestions, bug reports, or partner with PRANVYRA.'}
          </p>
          <button
            onClick={onOpenContact}
            className="mt-2 px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>CONTACT & FEEDBACK</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
        <p>© 2026 PRANVYRA. Zero Auth • Open Environmental Intelligence • India-First.</p>
        <p className="flex items-center gap-1">
          Developed with <Heart className="w-3 h-3 text-rose-500 inline fill-rose-500" /> for Indian Communities.
        </p>
      </div>
    </footer>
  );
};

import React from 'react';
import { Mail, ExternalLink, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { Language } from '../../types';

interface FooterProps {
  language: Language;
  onOpenContact: () => void;
}

export const Footer: React.FC<FooterProps> = ({ language, onOpenContact }) => {
  const isHi = language === 'hi';
  return (
    <footer className="w-full bg-white dark:bg-[#132220] border-t border-[#E3EAE5] dark:border-[#25403B] text-[#64736F] dark:text-[#A9BCB7] py-8 px-4 sm:px-6 mt-12">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-6">
        <div className="md:col-span-2 space-y-2.5">
          <Logo size="sm" showTagline={true} />
          <p className="text-xs leading-relaxed max-w-md">
            {isHi
              ? 'भारत का पारदर्शी, साक्ष्य-आधारित पारिवारिक एवं सामुदायिक वायु गुणवत्ता निर्णय मंच।'
              : "India's evidence-backed environmental intelligence and household air-protection platform built on transparent data provenance and CPCB NAQI standards."}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-[#164E48] dark:text-[#B8E36A] font-medium pt-0.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Central Pollution Control Board (CPCB) NAQI Methodology</span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <h4 className="font-bold text-[#172321] dark:text-white">
            {isHi ? 'निर्माता' : 'Platform Creator'}
          </h4>
          <p className="font-semibold text-[#172321] dark:text-white">Badal Kumar Sahu</p>
          <p>PromptWars Virtual — Challenge 06</p>
          <div className="space-y-1 pt-1">
            <a
              href="mailto:badalsahu200ns@gmail.com"
              className="text-[#164E48] dark:text-[#B8E36A] hover:underline flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              badalsahu200ns@gmail.com
            </a>
            <a
              href="https://badalsahu200ns-png.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#247C70] dark:text-[#A9BCB7] hover:underline flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              badalsahu200ns-png.github.io
            </a>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <h4 className="font-bold text-[#172321] dark:text-white">
            {isHi ? 'सहायता एवं संपर्क' : 'Support & Feedback'}
          </h4>
          <p>
            {isHi
              ? 'सुझाव, बग रिपोर्ट या सहयोग के लिए संपर्क करें।'
              : 'Share product feedback, data provenance notes, or community inquiries.'}
          </p>
          <button
            type="button"
            onClick={onOpenContact}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white font-semibold transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#B8E36A]" />
            <span>{isHi ? 'संपर्क करें' : 'Contact & Feedback'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-4 border-t border-[#E3EAE5] dark:border-[#25403B] flex flex-col sm:flex-row items-center justify-between text-xs text-[#899691] gap-2">
        <p>© 2026 PRANVYRA · Environmental decision support, not clinical medical advice.</p>
        <p>India-First Clean Air Intelligence</p>
      </div>
    </footer>
  );
};


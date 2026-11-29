import React from 'react';
import {
  LayoutDashboard,
  Wind,
  Map as MapIcon,
  Shield,
  Sliders,
  Home,
  Calendar,
  Users,
  Leaf,
  FileCheck2,
  Bot,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { Language, NavTab } from '../../types';

interface SidebarProps {
  language: Language;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarNavItem {
  key: NavTab;
  labelEn: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'intelligence' | 'household' | 'action' | 'system';
}

const NAV_ITEMS: SidebarNavItem[] = [
  { key: 'overview', labelEn: 'Overview', labelHi: 'अवलोकन', icon: LayoutDashboard, group: 'intelligence' },
  { key: 'air-intelligence', labelEn: 'Air Quality Intelligence', labelHi: 'वायु आसूचना', icon: Wind, group: 'intelligence' },
  { key: 'live-map', labelEn: 'Live Air Quality Map', labelHi: 'लाइव वायु मानचित्र', icon: MapIcon, group: 'intelligence' },
  { key: 'family-planner', labelEn: 'Family Air Twin', labelHi: 'फैमिली एयर ट्विन', icon: Shield, group: 'household' },
  { key: 'air-to-action', labelEn: 'Air-to-Action Planner', labelHi: 'नियम एवं कार्रवाई', icon: Sliders, group: 'household' },
  { key: 'indoor-air', labelEn: 'Indoor Air Audit', labelHi: 'इनडोर वायु ऑडिट', icon: Home, group: 'household' },
  { key: 'daily-routine', labelEn: 'Daily Routine Planner', labelHi: 'दैनिक दिनचर्या', icon: Calendar, group: 'household' },
  { key: 'community', labelEn: 'Community Intelligence', labelHi: 'सामुदायिक पहल', icon: Users, group: 'action' },
  { key: 'green-impact', labelEn: 'Green Impact', labelHi: 'हरित प्रभाव', icon: Leaf, group: 'action' },
  { key: 'evidence-ledger', labelEn: 'Evidence Ledger', labelHi: 'साक्ष्य लेजर', icon: FileCheck2, group: 'action' },
  { key: 'ai-copilot', labelEn: 'AI Copilot', labelHi: 'एआई कोपायलट', icon: Bot, group: 'system' },
  { key: 'settings', labelEn: 'Settings', labelHi: 'सेटिंग्स', icon: Settings, group: 'system' },
];

const GROUP_LABELS: Record<SidebarNavItem['group'], { en: string; hi: string }> = {
  intelligence: { en: 'Intelligence', hi: 'वायु आसूचना' },
  household: { en: 'Household Protection', hi: 'परिवार सुरक्षा' },
  action: { en: 'Action & Transparency', hi: 'कार्रवाई एवं साक्ष्य' },
  system: { en: 'Assistant & System', hi: 'सहायक एवं सिस्टम' },
};

export const Sidebar: React.FC<SidebarProps> = ({
  language,
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const isHi = language === 'hi';
  const groups: SidebarNavItem['group'][] = ['intelligence', 'household', 'action', 'system'];

  const renderNavList = (isCollapsedView: boolean) => (
    <nav aria-label="Primary Sidebar Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
      {groups.map((grp) => {
        const items = NAV_ITEMS.filter((i) => i.group === grp);
        return (
          <div key={grp} className="space-y-1">
            {!isCollapsedView && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-[#899691] dark:text-[#7C948E]">
                {isHi ? GROUP_LABELS[grp].hi : GROUP_LABELS[grp].en}
              </div>
            )}
            {items.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.key;
              const label = isHi ? item.labelHi : item.labelEn;
              return (
                <button
                  key={item.key}
                  type="button"
                  title={isCollapsedView ? label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    onTabChange(item.key);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isCollapsedView ? 'justify-center' : 'justify-start'
                  } ${
                    isActive
                      ? 'bg-[#164E48] text-white shadow-sm'
                      : 'text-[#172321] dark:text-[#DCE8E4] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531]'
                  }`}
                >
                  <IconComp
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#B8E36A]' : 'text-[#47716B] dark:text-[#8FB7AF]'
                    }`}
                  />
                  {!isCollapsedView && <span className="truncate">{label}</span>}
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-[#132220] border-r border-[#E3EAE5] dark:border-[#25403B] transition-[width] duration-200 z-30 ${
          collapsed ? 'w-[74px]' : 'w-[256px]'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-[#E3EAE5] dark:border-[#25403B] px-3 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="text-left focus:outline-none min-w-0"
            aria-label="PRANVYRA Overview"
          >
            <Logo size="sm" showTagline={false} iconOnly={collapsed} />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isHi ? 'साइडबार संक्षिप्त करें' : 'Collapse sidebar'}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-[#64736F] hover:text-[#164E48] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderNavList(collapsed)}

        <div className="p-2.5 border-t border-[#E3EAE5] dark:border-[#25403B]">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isHi ? 'साइडबार खोलें' : 'Expand sidebar'}
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center p-2 rounded-xl text-[#64736F] hover:text-[#164E48] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          ) : (
            <div className="rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] px-3 py-2.5 text-[11px] text-[#64736F] dark:text-[#A9BCB7] leading-snug">
              <div className="font-semibold text-[#164E48] dark:text-[#B8E36A]">
                CPCB NAQI Standard
              </div>
              <div className="mt-0.5">
                {isHi
                  ? 'सत्यापित पर्यावरणीय डेटा व पारदर्शी नियम'
                  : 'Transparent provenance · India-first guidance'}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#103B36]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#132220] border-r border-[#E3EAE5] dark:border-[#25403B] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E3EAE5] dark:border-[#25403B]">
              <Logo size="sm" showTagline={false} />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#64736F] hover:text-[#172321] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(false)}
          </div>
        </div>
      )}
    </>
  );
};

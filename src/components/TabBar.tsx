import type { ReactNode } from 'react';
import type { AppIconTheme, TabId } from '../types';
import { AppIcon } from './AppIcon';
import { FocusIcon, StatsIcon, TodayIcon } from './Icons';

interface TabBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  appIcon?: AppIconTheme;
  sidebarFooter?: ReactNode;
}

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'today', label: 'Hôm nay' },
  { id: 'focus', label: 'Tập trung' },
  { id: 'stats', label: 'Thống kê' },
];

function renderIcon(id: TabId, filled: boolean) {
  switch (id) {
    case 'today':
      return <TodayIcon filled={filled} />;
    case 'focus':
      return <FocusIcon filled={filled} />;
    case 'stats':
      return <StatsIcon filled={filled} />;
  }
}

export function TabBar({ activeTab, onSelectTab }: TabBarProps) {
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab)
  );

  return (
    <nav className="tabbar glass" aria-label="Điều hướng chính">
      <div
        className="tabbar__pill"
        aria-hidden="true"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {TABS.map((tab) => {
        const isCurrent = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            className="tab"
            aria-current={isCurrent ? 'page' : undefined}
            onClick={() => onSelectTab(tab.id)}
          >
            <span className="tab__icon">{renderIcon(tab.id, isCurrent)}</span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function SidebarNav({
  activeTab,
  onSelectTab,
  appIcon = 'blue',
  sidebarFooter,
}: TabBarProps) {
  return (
    <aside className="sidebar glass" aria-label="Điều hướng chính">
      <div className="sidebar-brand">
        <AppIcon theme={appIcon} size={32} />
        <span className="sidebar-brand__name">FocusFlow</span>
      </div>
      {TABS.map((tab) => {
        const isCurrent = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            className="sidebar-item"
            aria-current={isCurrent ? 'page' : undefined}
            onClick={() => onSelectTab(tab.id)}
          >
            {renderIcon(tab.id, isCurrent)}
            <span>{tab.label}</span>
          </button>
        );
      })}
      {sidebarFooter && <div className="sidebar-footer">{sidebarFooter}</div>}
    </aside>
  );
}

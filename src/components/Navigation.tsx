import type { ComponentType, SVGProps } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronRight,
  LayoutDashboard,
  RefreshCw,
  Search,
  Settings,
  Target,
  Bell,
  MoonStar,
} from 'lucide-react';
import type { Snapshot } from '../types';
import type { Route, AppView } from '../lib/routes';
import { formatLongDate, formatRelativeSync } from '../lib/date';
import { cx } from './ui';

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number }>;

interface NavItem {
  view: AppView;
  label: string;
  shortLabel: string;
  icon: IconType;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { view: 'overview', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard, href: '#/overview' },
  { view: 'tonight', label: 'Tối nay học gì', shortLabel: 'Tối nay', icon: MoonStar, href: '#/tonight' },
  { view: 'courses', label: 'Môn học', shortLabel: 'Môn', icon: BookOpen, href: '#/courses' },
  { view: 'grades', label: 'Điểm số', shortLabel: 'Điểm', icon: BarChart3, href: '#/grades' },
  { view: 'calendar', label: 'Lịch & deadline', shortLabel: 'Lịch', icon: CalendarDays, href: '#/calendar' },
  { view: 'planner', label: 'Mục tiêu GPA', shortLabel: 'Mục tiêu', icon: Target, href: '#/planner' },
];

export const VIEW_TITLE: Record<AppView, string> = {
  overview: 'Tổng quan',
  tonight: 'Tối nay học gì',
  courses: 'Môn học',
  course: 'Môn học',
  grades: 'Điểm số',
  calendar: 'Lịch & deadline',
  planner: 'Mục tiêu GPA',
  settings: 'Cài đặt',
};

export const VIEW_ICON: Record<AppView, IconType> = {
  overview: LayoutDashboard,
  tonight: MoonStar,
  courses: BookOpen,
  course: BookOpen,
  grades: BarChart3,
  calendar: CalendarDays,
  planner: Target,
  settings: Settings,
};

function isActive(item: NavItem, route: Route): boolean {
  if (item.view === 'courses') return route.view === 'courses' || route.view === 'course';
  return item.view === route.view;
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <a className={cx('brand', compact && 'brand-compact')} href="#/overview" aria-label="DuDu × UTH — Tổng quan">
      <img className="brand-avatar" src="./brand/dudu-avatar.png" alt="" width={compact ? 34 : 48} height={compact ? 34 : 48} />
      <span className="brand-text">
        <strong>DuDu <em>×</em> UTH</strong>
        {!compact && <small>Góc học tập</small>}
      </span>
    </a>
  );
}

export function Sidebar({
  route,
  snapshot,
  lowCount,
}: {
  route: Route;
  snapshot: Snapshot;
  lowCount: number;
}) {
  return (
    <aside className="sidebar" aria-label="Điều hướng chính">
      <div className="sidebar-top">
        <BrandMark />
        <div className="sidebar-term">{snapshot.profile.termLabel}</div>
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.view}
              href={item.href}
              className={cx('nav-item', isActive(item, route) && 'nav-item-active')}
              aria-current={isActive(item, route) ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={2} />
              <span>{item.label}</span>
              {item.view === 'grades' && lowCount > 0 && (
                <span className="nav-dot" aria-label={`${lowCount} đầu điểm dưới ngưỡng`} />
              )}
            </a>
          );
        })}
        <div className="nav-divider" />
        <a
          href="#/settings"
          className={cx('nav-item', route.view === 'settings' && 'nav-item-active')}
          aria-current={route.view === 'settings' ? 'page' : undefined}
        >
          <Settings size={18} strokeWidth={2} />
          <span>Cài đặt</span>
        </a>
      </nav>
      <div className="sidebar-bottom">
        <div
          className={cx('sync-pill', snapshot.source === 'uth' && snapshot.sync?.partial && 'sync-pill-partial')}
          title={
            snapshot.source === 'uth' && snapshot.sync?.partial
              ? 'Lần đồng bộ gần nhất chỉ đọc được một phần — dữ liệu cũ của phần lỗi vẫn được giữ'
              : 'Dữ liệu học tập được lưu cục bộ trên máy này'
          }
        >
          <span className="sync-dot" />
          <span>
            {snapshot.source === 'demo'
              ? 'Dữ liệu minh hoạ · mới tạo'
              : snapshot.sync?.partial
                ? 'Đồng bộ một phần — xem Cài đặt'
                : `Đã đồng bộ ${formatRelativeSync(snapshot.syncedAt)}`}
          </span>
        </div>
        <a className="sidebar-profile" href="#/settings">
          <img className="avatar avatar-img" src="./brand/dudu-avatar.png" alt="" width={44} height={44} />
          <span className="sidebar-profile-text">
            <strong>{snapshot.profile.name}</strong>
            <small>{snapshot.profile.bio || 'Sinh viên UTH'}</small>
          </span>
          <ChevronRight size={16} />
        </a>
      </div>
    </aside>
  );
}

export function Topbar({
  snapshot,
  route,
  syncing,
  onSync,
  onOpenSearch,
  hasAlerts,
  onOpenNotifications,
}: {
  snapshot: Snapshot;
  route: Route;
  syncing: boolean;
  onSync: () => void;
  onOpenSearch: () => void;
  hasAlerts: boolean;
  onOpenNotifications: () => void;
}) {
  const PageIcon = VIEW_ICON[route.view];
  return (
    <header className="topbar">
      <div className="topbar-mobile-brand">
        <BrandMark compact />
      </div>
      <div className="topbar-page">
        <PageIcon size={19} strokeWidth={2} />
        <div className="topbar-page-copy">
          <span>{VIEW_TITLE[route.view]}</span>
          <small>{formatLongDate(new Date())} · {snapshot.profile.termLabel}</small>
        </div>
      </div>
      <div className="topbar-actions">
        <button className="topbar-search" type="button" onClick={onOpenSearch}>
          <Search size={17} />
          <span>Tìm môn, bài kiểm tra…</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button className="btn btn-primary topbar-sync" type="button" onClick={onSync} disabled={syncing}>
          <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
          {syncing ? 'Đang đồng bộ…' : snapshot.source === 'demo' ? 'Đăng nhập UTH' : 'Đồng bộ UTH'}
        </button>
        <button
          className="icon-button topbar-bell"
          type="button"
          aria-label={hasAlerts ? 'Có việc cần chú ý' : 'Thông báo'}
          onClick={onOpenNotifications}
        >
          <Bell size={18} />
          {hasAlerts && <span className="bell-dot" />}
        </button>
        <img className="avatar avatar-top avatar-img" src="./brand/dudu-avatar.png" alt={snapshot.profile.name} title={snapshot.profile.name} width={38} height={38} />
      </div>
    </header>
  );
}

export function MobileNav({ route }: { route: Route }) {
  const item = NAV_ITEMS.find((n) => isActive(n, route)) ?? NAV_ITEMS[0];
  const activeView = item.view;
  const mobileItems = NAV_ITEMS.filter((n) => n.view !== 'tonight');
  return (
    <nav className="mobile-nav" aria-label="Điều hướng di động">
      {mobileItems.map((n) => {
        const Icon = n.icon;
        return (
          <a
            key={n.view}
            href={n.href}
            className={cx('mobile-nav-item', activeView === n.view && 'mobile-nav-item-active')}
            aria-current={activeView === n.view ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={2} />
            <span>{n.shortLabel}</span>
          </a>
        );
      })}
      <a
        href="#/settings"
        className={cx('mobile-nav-item', route.view === 'settings' && 'mobile-nav-item-active')}
        aria-current={route.view === 'settings' ? 'page' : undefined}
      >
        <Settings size={20} strokeWidth={2} />
        <span>Tôi</span>
      </a>
    </nav>
  );
}

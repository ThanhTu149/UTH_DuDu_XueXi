import { useEffect, useId, type CSSProperties, type ReactNode } from 'react';
import {
  Atom,
  BookOpen,
  Code2,
  Cpu,
  Languages,
  Sigma,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { CourseTone } from '../types';
import type { CourseStatus, Priority } from '../lib/analytics';
import { STATUS_LABEL } from '../lib/analytics';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function StatusPill({
  status,
  label,
  className,
}: {
  status: CourseStatus;
  label?: string;
  className?: string;
}) {
  return <span className={cx('status-pill', `status-${status}`, className)}>{label ?? STATUS_LABEL[status]}</span>;
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  urgent: 'Gấp',
  high: 'Cao',
  medium: 'Đáng chú ý',
  low: 'Thấp',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={cx('priority-pill', `priority-${priority}`)}>{PRIORITY_LABEL[priority]}</span>;
}

const COURSE_GLYPHS: Record<CourseTone, LucideIcon> = {
  indigo: BookOpen,
  sky: Cpu,
  violet: Sigma,
  teal: Atom,
  amber: Code2,
  rose: Languages,
};

export function CourseGlyph({ tone, size = 'md' }: { tone: CourseTone; size?: 'sm' | 'md' | 'lg' }) {
  const Icon = COURSE_GLYPHS[tone] ?? BookOpen;
  return (
    <span className={cx('course-glyph', `tone-${tone}`, `course-glyph-${size}`)} aria-hidden="true">
      <Icon size={size === 'lg' ? 26 : size === 'sm' ? 14 : 18} strokeWidth={2} />
    </span>
  );
}

export function ProgressBar({
  value,
  color,
  ariaLabel,
  className,
  style,
}: {
  value: number;
  color?: string;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cx('progress-track', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={ariaLabel}
      style={style}
    >
      <div
        className="progress-fill"
        style={{ width: `${safe}%`, background: color ?? 'var(--primary)' }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 96,
  stroke = 8,
  track = 'rgba(255,255,255,.16)',
  color = '#1ed3ad',
  children,
  ariaLabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  track?: string;
  color?: string;
  children?: ReactNode;
  ariaLabel?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      className="ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? `${Math.round(safe)}%`}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${safe} 100`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}

export function Sparkline({
  values,
  width = 112,
  height = 44,
  color = 'var(--primary)',
  fill = true,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  fill?: boolean;
}) {
  const gradientId = useId().replaceAll(':', '');
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = 2 + (index / (values.length - 1)) * (width - 4);
    const y = height - 4 - ((value - min) / span) * (height - 10);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1][0].toFixed(1)},${height} L${points[0][0].toFixed(1)},${height} Z`;
  return (
    <svg className="sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${gradientId})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: width }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            {eyebrow && <div className="modal-eyebrow">{eyebrow}</div>}
            <h2 className="modal-title">{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Đóng hộp thoại">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function DemoBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="demo-badge">Dữ liệu minh hoạ</span>;
}

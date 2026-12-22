import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { Snapshot } from '../types';
import { assessmentScore10, getAttentionItems } from '../lib/analytics';
import { formatDue } from '../lib/date';
import { Modal } from './ui';

interface SearchResult {
  id: string;
  kind: 'course' | 'assessment' | 'deadline';
  title: string;
  subtitle: string;
  href: string;
}

function normalize(value: string): string {
  return value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function buildResults(snapshot: Snapshot, query: string): SearchResult[] {
  const q = normalize(query.trim());
  const results: SearchResult[] = [];
  for (const course of snapshot.courses) {
    const hay = normalize(`${course.name} ${course.code} ${course.lecturer ?? ''} ${course.highlight ?? ''}`);
    if (!q || hay.includes(q)) {
      results.push({
        id: `course-${course.id}`,
        kind: 'course',
        title: course.name,
        subtitle: `${course.code} · ${course.credits} tín chỉ`,
        href: `#/courses/${course.id}`,
      });
    }
    for (const a of course.assessments) {
      const aHay = normalize(`${a.name} ${course.name} ${course.code}`);
      if (q && aHay.includes(q)) {
        const score = assessmentScore10(a);
        results.push({
          id: `assessment-${a.id}`,
          kind: 'assessment',
          title: a.name,
          subtitle: `${course.shortName || course.name} · ${score == null ? 'chưa có điểm' : `${score.toFixed(1)}/10`} · ${a.weight}%`,
          href: `#/courses/${course.id}`,
        });
      }
    }
  }
  if (q) {
    for (const item of getAttentionItems(snapshot)) {
      if (!item.dueAt) continue;
      if (normalize(`${item.title} ${item.courseName ?? ''}`).includes(q)) {
        results.push({
          id: `deadline-${item.id}`,
          kind: 'deadline',
          title: item.title,
          subtitle: `${item.courseName ?? 'Deadline'} · ${formatDue(item.dueAt)}`,
          href: item.courseId && item.targetView === 'course' ? `#/courses/${item.courseId}` : '#/calendar',
        });
      }
    }
  }
  if (!q) {
    results.push(
      { id: 'nav-grades', kind: 'assessment', title: 'Điểm số', subtitle: 'Xem toàn bộ đầu điểm và radar', href: '#/grades' },
      { id: 'nav-calendar', kind: 'deadline', title: 'Lịch & deadline', subtitle: 'Việc sắp tới hạn và quá hạn', href: '#/calendar' },
      { id: 'nav-planner', kind: 'course', title: 'Mục tiêu GPA', subtitle: 'Thử kịch bản điểm cho học kỳ', href: '#/planner' },
    );
  }
  return results.slice(0, 14);
}

export function CommandPalette({
  open,
  onClose,
  snapshot,
}: {
  open: boolean;
  onClose: () => void;
  snapshot: Snapshot;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => buildResults(snapshot, query), [snapshot, query]);
  const closeAndReset = () => {
    setQuery('');
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(handle);
  }, [open]);

  return (
    <Modal open={open} onClose={closeAndReset} title="Tìm nhanh" eyebrow="Ctrl K · Môn học, đầu điểm, deadline" width={620}>
      <div className="palette-search">
        <Search size={18} />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Gõ tên môn, bài kiểm tra, deadline…"
          aria-label="Tìm nhanh trong dữ liệu học tập"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) {
              window.location.hash = results[0].href;
              closeAndReset();
            }
          }}
        />
      </div>
      <div className="palette-results">
        {results.length === 0 ? (
          <p className="palette-empty">Không tìm thấy “{query}”. Thử từ khoá ngắn hơn nhé.</p>
        ) : (
          results.map((result) => (
            <a
              key={result.id}
              className="palette-result"
              href={result.href}
              onClick={closeAndReset}
            >
              <span className={`palette-kind palette-${result.kind}`}>
                {result.kind === 'course' ? 'Môn' : result.kind === 'assessment' ? 'Điểm' : 'Hạn'}
              </span>
              <span>
                <strong>{result.title}</strong>
                <small>{result.subtitle}</small>
              </span>
              <ArrowUpRight size={15} />
            </a>
          ))
        )}
      </div>
    </Modal>
  );
}

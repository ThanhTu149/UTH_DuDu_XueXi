import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { Snapshot } from '../types';
import { assessmentScore10, getAttentionItems } from '../lib/analytics';
import { formatDue } from '../lib/date';
import {
  formatFileSize,
  getCourseShortName,
  getMaterialTypeMeta,
  normalizeSearch,
  quizStatusMeta,
} from '../lib/learning';
import { Modal } from './ui';

interface SearchResult {
  id: string;
  kind: 'course' | 'assessment' | 'deadline' | 'material' | 'assignment' | 'quiz' | 'note' | 'inbox' | 'sync';
  title: string;
  subtitle: string;
  href: string;
}

function normalize(value: string): string {
  return normalizeSearch(value);
}

const KIND_LABEL: Record<SearchResult['kind'], string> = {
  course: 'Môn',
  assessment: 'Điểm',
  deadline: 'Hạn',
  material: 'Học liệu',
  assignment: 'Bài tập',
  quiz: 'Quiz',
  note: 'Ghi chú',
  inbox: 'Thông báo',
  sync: 'Đồng bộ',
};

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
  if (q && snapshot.library) {
    for (const material of snapshot.library.materials) {
      const hay = normalize(
        `${material.name} ${material.fileName ?? ''} ${material.description ?? ''} ${getCourseShortName(snapshot, material.courseId)}`,
      );
      if (!hay.includes(q)) continue;
      const type = getMaterialTypeMeta(material);
      results.push({
        id: `material-${material.id}`,
        kind: 'material',
        title: material.name,
        subtitle: `${getCourseShortName(snapshot, material.courseId)} · ${type.label}${material.sizeBytes ? ` · ${formatFileSize(material.sizeBytes)}` : ''}`,
        href: `#/materials/${material.courseId}`,
      });
    }
    for (const assignment of snapshot.library.assignments) {
      if (!normalize(`${assignment.name} ${assignment.description ?? ''} ${getCourseShortName(snapshot, assignment.courseId)}`).includes(q)) continue;
      results.push({
        id: `assignment-${assignment.id}`,
        kind: 'assignment',
        title: assignment.name,
        subtitle: `${getCourseShortName(snapshot, assignment.courseId)}${assignment.dueAt ? ` · ${formatDue(assignment.dueAt)}` : ''}`,
        href: `#/assignments/${assignment.courseId}`,
      });
    }
    for (const quiz of snapshot.library.quizzes) {
      if (!normalize(`${quiz.name} ${quiz.description ?? ''} ${getCourseShortName(snapshot, quiz.courseId)}`).includes(q)) continue;
      results.push({
        id: `quiz-${quiz.id}`,
        kind: 'quiz',
        title: quiz.name,
        subtitle: `${getCourseShortName(snapshot, quiz.courseId)} · ${quizStatusMeta(quiz, new Date()).label}`,
        href: '#/review',
      });
    }
    for (const mail of snapshot.library.inbox) {
      if (!normalize(`${mail.subject} ${mail.bodyText ?? ''} ${mail.courseName ?? ''} ${mail.forumName ?? ''}`).includes(q)) continue;
      results.push({
        id: `inbox-${mail.id}`,
        kind: 'inbox',
        title: mail.subject,
        subtitle: `${mail.courseName ?? ''} · ${mail.kind === 'announcement' ? 'Thông báo' : 'Diễn đàn'}`,
        href: '#/inbox',
      });
    }
  }
  if (q) {
    for (const note of snapshot.notes ?? []) {
      if (!normalize(`${note.title} ${note.body} ${(note.tags ?? []).join(' ')}`).includes(q)) continue;
      results.push({
        id: `note-${note.id}`,
        kind: 'note',
        title: note.title,
        subtitle: `${note.courseId ? getCourseShortName(snapshot, note.courseId) : 'Ghi chú'} · ${note.body.replace(/\s+/g, ' ').slice(0, 60)}`,
        href: '#/notes',
      });
    }
  }
  if (!q) {
    results.push(
      { id: 'nav-materials', kind: 'material', title: 'Học liệu', subtitle: 'Thư viện tài liệu, bài giảng và ghi chú liên kết', href: '#/materials' },
      { id: 'nav-assignments', kind: 'assignment', title: 'Bài tập', subtitle: 'Hạn nộp, trạng thái nộp và checklist', href: '#/assignments' },
      { id: 'nav-review', kind: 'quiz', title: 'Ôn tập & Quiz', subtitle: 'Quiz UTH và phiên ôn nhanh', href: '#/review' },
      { id: 'nav-notes', kind: 'note', title: 'Ghi chú', subtitle: 'Ghi chú và thẻ ghi nhớ của bạn', href: '#/notes' },
      { id: 'nav-focus', kind: 'deadline', title: 'Tập trung', subtitle: 'Pomodoro 25/50 phút gắn với việc thật', href: '#/focus' },
      { id: 'nav-sync', kind: 'sync', title: 'Trung tâm đồng bộ', subtitle: 'Clone học liệu UTH về máy', href: '#/sync' },
      { id: 'nav-grades', kind: 'assessment', title: 'Điểm số', subtitle: 'Xem toàn bộ đầu điểm và radar', href: '#/grades' },
      { id: 'nav-calendar', kind: 'deadline', title: 'Lịch & deadline', subtitle: 'Việc sắp tới hạn và quá hạn', href: '#/calendar' },
      { id: 'nav-planner', kind: 'course', title: 'Mục tiêu GPA', subtitle: 'Thử kịch bản điểm cho học kỳ', href: '#/planner' },
    );
  }
  return results.slice(0, 18);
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
    <Modal open={open} onClose={closeAndReset} title="Tìm nhanh" eyebrow="Ctrl K · Môn học, học liệu, bài tập, ghi chú…" width={620}>
      <div className="palette-search">
        <Search size={18} />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Gõ tên môn, học liệu, bài tập, ghi chú…"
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
              <span className={`palette-kind palette-${result.kind}`}>{KIND_LABEL[result.kind]}</span>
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

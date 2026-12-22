import type { AttentionItem, Priority } from './analytics';
import { getAttentionItems } from './analytics';
import type { Snapshot } from '../types';

export interface StudyPlanBlock {
  id: string;
  kind: 'deadline' | 'review' | 'buffer';
  title: string;
  courseName?: string;
  minutes: number;
  reason: string;
  url?: string;
  courseId?: string;
  targetView?: AttentionItem['targetView'];
  itemId?: string;
  priority?: Priority;
  startOffsetMinutes: number;
  endOffsetMinutes: number;
}

export interface DeferredStudyItem {
  id: string;
  title: string;
  courseName?: string;
  minutes: number;
  reason: string;
}

export interface StudyPlan {
  now: Date;
  availableMinutes: number;
  plannedMinutes: number;
  bufferMinutes: number;
  totalDemandMinutes: number;
  blocks: StudyPlanBlock[];
  deferred: DeferredStudyItem[];
  message: string;
}

function lower(text: string): string {
  return text.toLocaleLowerCase('vi');
}

/** Ước lượng thô thời lượng — người dùng vẫn có thể xem đây là gợi ý, không phải cam kết. */
export function estimateStudyMinutes(item: Pick<AttentionItem, 'kind' | 'title'>): number {
  if (item.kind === 'low-score') return 25;
  const title = lower(item.title);
  if (/đăng ký|groupselect/.test(title)) return 20;
  if (/bài tập nhóm|thuyết trình|đồ án|báo cáo|project/.test(title)) return 50;
  if (/thi|cuối kỳ|giữa kỳ|kiểm tra|quiz/.test(title)) return 40;
  return 30;
}

function plannerRank(item: AttentionItem, now: Date): number {
  if (item.kind === 'low-score') return 1;
  if (!item.dueAt) return 3;
  const due = Date.parse(item.dueAt);
  if (!Number.isFinite(due)) return 4;
  const hours = (due - now.getTime()) / 3_600_000;
  if (hours >= 0 && hours <= 24) return 0;
  if (hours > 24 && hours <= 72) return 2;
  if (hours < 0) return 3;
  return 4;
}

function toCandidate(item: AttentionItem, now: Date): {
  item: AttentionItem;
  title: string;
  minutes: number;
  reason: string;
  rank: number;
} {
  if (item.kind === 'low-score') {
    const [rawName, rawScore] = item.title.split(' chỉ đạt ');
    const score = rawScore ? rawScore.replace(/\/10$/, '') : '';
    return {
      item,
      title: `Ôn lại ${rawName}`,
      minutes: estimateStudyMinutes(item),
      reason: score ? `Điểm ${score}/10 — nên ôn lại` : 'Điểm dưới ngưỡng — nên ôn lại',
      rank: plannerRank(item, now),
    };
  }
  return {
    item,
    title: item.title,
    minutes: estimateStudyMinutes(item),
    reason: item.meta,
    rank: plannerRank(item, now),
  };
}

/**
 * "Tối nay học gì?" — xếp các việc còn cứu được vào số phút người dùng có.
 * Không cố nhét hết: việc không vừa sẽ nằm ở `deferred` kèm lý do để người dùng
 * biết mình phải dời gì thay vì nhận một danh sách dài không làm nổi.
 */
export function buildTonightPlan(snapshot: Snapshot, now: Date, availableMinutes: number): StudyPlan {
  const available = Math.max(15, Math.min(600, Math.round(availableMinutes / 5) * 5));
  const buffer = Math.min(20, Math.max(5, Math.round((available * 0.17) / 5) * 5));
  const usable = Math.max(0, available - buffer);

  const attention = getAttentionItems(snapshot, now);
  const candidates = attention
    .filter((item) => !!item.dueAt || item.kind === 'low-score')
    .map((item) => toCandidate(item, now))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.item.priority !== b.item.priority) {
        const order: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
        return order[a.item.priority] - order[b.item.priority];
      }
      if (a.item.dueAt && b.item.dueAt) return Date.parse(a.item.dueAt) - Date.parse(b.item.dueAt);
      return a.item.id.localeCompare(b.item.id);
    });

  const blocks: StudyPlanBlock[] = [];
  const deferred: DeferredStudyItem[] = [];
  let remaining = usable;
  let offset = 0;
  let totalDemand = 0;

  for (const candidate of candidates) {
    totalDemand += candidate.minutes;
    const { item } = candidate;
    if (remaining < 15) {
      deferred.push({
        id: item.id,
        title: candidate.title,
        courseName: item.courseName,
        minutes: candidate.minutes,
        reason: candidate.reason,
      });
      continue;
    }
    const fits = candidate.minutes <= remaining;
    const minutes = fits ? candidate.minutes : Math.floor(remaining / 5) * 5;
    if (minutes < 15) {
      deferred.push({
        id: item.id,
        title: candidate.title,
        courseName: item.courseName,
        minutes: candidate.minutes,
        reason: candidate.reason,
      });
      continue;
    }
    blocks.push({
      id: item.id,
      kind: item.kind === 'low-score' ? 'review' : 'deadline',
      title: fits ? candidate.title : `${candidate.title} — làm trước một phần`,
      courseName: item.courseName,
      minutes,
      reason: fits ? candidate.reason : `${candidate.reason} · còn lại làm tiếp sau`,
      url: item.url,
      courseId: item.courseId,
      targetView: item.targetView,
      itemId: item.id,
      priority: item.priority,
      startOffsetMinutes: offset,
      endOffsetMinutes: offset + minutes,
    });
    if (!fits) {
      const leftover = candidate.minutes - minutes;
      if (leftover > 0) {
        deferred.push({
          id: `${item.id}-rest`,
          title: `${candidate.title} — phần còn lại`,
          courseName: item.courseName,
          minutes: leftover,
          reason: `${candidate.reason} · còn ${leftover} phút làm tiếp sau`,
        });
      }
    }
    offset += minutes;
    remaining -= minutes;
    // Việc dài hơn quỹ thời gian được cắt thành một phần vừa sức;
    // KHÔNG dừng vòng lặp ở đây — mọi việc phía sau vẫn phải hiện trong "Việc nên dời".
  }
  if (buffer > 0) {
    blocks.push({
      id: 'buffer',
      kind: 'buffer',
      title: 'Dự phòng & nghỉ',
      minutes: buffer,
      reason: 'Để thở, hoặc bù nếu bài lâu hơn dự kiến',
      startOffsetMinutes: offset,
      endOffsetMinutes: offset + buffer,
    });
  }

  const planned = blocks.filter((block) => block.kind !== 'buffer').reduce((sum, block) => sum + block.minutes, 0);
  const fitsAll = deferred.length === 0;
  const message = fitsAll
    ? totalDemand === 0
      ? 'Tối nay chưa có việc gì gấp. Nghỉ ngơi hoặc ôn nhẹ một chút nhé.'
      : `Vừa đủ cho ${planned} phút tập trung, còn ${buffer} phút dự phòng.`
    : totalDemand > available
      ? `Có khoảng ${totalDemand} phút việc mà tối nay chỉ có ${available} phút. Mình ưu tiên việc gấp nhất; phần còn lại nên dời.`
      : `Tối nay chỉ cần ${planned} phút cho việc gấp; phần còn dư để dự phòng hoặc nghỉ.`;

  return {
    now,
    availableMinutes: available,
    plannedMinutes: planned,
    bufferMinutes: buffer,
    totalDemandMinutes: totalDemand,
    blocks,
    deferred,
    message,
  };
}

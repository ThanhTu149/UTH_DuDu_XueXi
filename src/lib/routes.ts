export type AppView = 'overview' | 'tonight' | 'courses' | 'course' | 'grades' | 'calendar' | 'planner' | 'settings';

export interface Route {
  view: AppView;
  courseId?: string;
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const parts = clean.split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts.length) return { view: 'overview' };
  const [head, tail] = parts;
  switch (head) {
    case 'overview':
      return { view: 'overview' };
    case 'tonight':
      return { view: 'tonight' };
    case 'courses':
      return tail ? { view: 'course', courseId: tail } : { view: 'courses' };
    case 'grades':
      return { view: 'grades' };
    case 'calendar':
      return { view: 'calendar' };
    case 'planner':
      return { view: 'planner' };
    case 'settings':
      return { view: 'settings' };
    default:
      return { view: 'overview' };
  }
}

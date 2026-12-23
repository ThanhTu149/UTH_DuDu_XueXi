export type SourceMode = 'demo' | 'uth';

export type CourseTone = 'indigo' | 'sky' | 'teal' | 'amber' | 'violet' | 'rose';

export type AssessmentKind =
  | 'quiz'
  | 'assignment'
  | 'attendance'
  | 'project'
  | 'midterm'
  | 'final'
  | 'other';

export type AssessmentStatus = 'graded' | 'pending' | 'missing' | 'upcoming' | 'not-graded';

export interface Assessment {
  id: string;
  name: string;
  kind: AssessmentKind;
  /** Trọng số phần trăm của đầu điểm (0–100). */
  weight: number;
  /** Điểm đã đạt, cùng thang với `maxScore`. null nếu chưa có điểm. */
  score: number | null;
  /** Thang điểm, mặc định 10. */
  maxScore?: number;
  status: AssessmentStatus;
  dueAt?: string;
  gradedAt?: string;
  note?: string;
  url?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  shortName?: string;
  credits: number;
  /** true khi LMS không trả về tín chỉ và ứng dụng đang tạm tính. */
  creditsEstimated?: boolean;
  lecturer?: string;
  room?: string;
  tone: CourseTone;
  /** Điểm hiện tại thang 10 (nếu Moodle đã có cột tổng). */
  currentScore?: number | null;
  /** Tỷ lệ trọng số đã có điểm (0–100). Nếu bỏ trống sẽ tự tính. */
  progress?: number;
  url?: string;
  lastActivityAt?: string;
  /** Dòng giới thiệu ngắn trên thẻ môn (do dữ liệu mẫu cung cấp). */
  highlight?: string;
  assessments: Assessment[];
}

export interface TaskItem {
  id: string;
  courseId?: string;
  title: string;
  detail?: string;
  dueAt: string;
  kind: AssessmentKind | 'other';
  completed?: boolean;
  url?: string;
}

export interface StudyDay {
  /** YYYY-MM-DD theo giờ địa phương. */
  date: string;
  minutes: number;
}

export interface StudentProfile {
  name: string;
  initials: string;
  university: string;
  term: string;
  termLabel: string;
  creditsGoal: number;
  bio?: string;
}

export interface Settings {
  targetGpa: number;
  weeklyStudyGoalMinutes: number;
  /** Điểm dưới ngưỡng này sẽ xuất hiện trong Radar điểm số. */
  lowGradeThreshold: number;
  reminders: boolean;
}

/** Các việc người dùng đã hoãn nhắc hoặc đánh dấu xử lý ngay trên widget. */
export interface AttentionDismissals {
  handled?: Record<string, string>;
  snoozed?: Record<string, string>;
}

export interface Snapshot {
  version: 1;
  source: SourceMode;
  syncedAt: string;
  profile: StudentProfile;
  courses: Course[];
  /** Deadline không gắn với một assessment (ví dụ: lịch thi, việc tự thêm). */
  tasks: TaskItem[];
  studyLog: StudyDay[];
  settings: Settings;
  warnings?: string[];
  /** Trạng thái lần đồng bộ gần nhất — để UI không báo "Đã đồng bộ" khi chỉ đọc được một phần. */
  sync?: SnapshotSync;
  attention?: AttentionDismissals;
  /** Học liệu, bài tập, quiz, thông báo đã clone từ UTH về máy (v3). */
  library?: LearningLibrary;
  /** Ghi chú học tập của người dùng (v3). */
  notes?: LearningNote[];
  /** Đánh dấu đã đọc / bookmark học liệu — tách khỏi dữ liệu UTH để sync không ghi đè. */
  libraryMarks?: LibraryMarks;
  /** Các phiên tập trung (Pomodoro) đã hoàn tất. */
  focusSessions?: FocusSession[];
}

/* ------------------------------------------------------------------ */
/* v3 · Kho học liệu UTH                                               */
/* ------------------------------------------------------------------ */

export type LibraryMaterialKind = 'file' | 'link' | 'page' | 'book' | 'folder' | 'video' | 'other';

export interface LibraryAttachment {
  name: string;
  url?: string;
  sizeBytes?: number;
  mimeType?: string;
  localPath?: string;
}

export interface LibraryMaterial {
  id: string;
  courseId: string;
  sectionId?: string;
  sectionName?: string;
  sectionOrder: number;
  moduleId: string;
  moduleName?: string;
  name: string;
  kind: LibraryMaterialKind;
  /** Module Moodle gốc: resource/folder/url/page/book/label/... */
  source: string;
  description?: string;
  /** Trang module trên UTH (mở để làm bài / xem đầy đủ). */
  url?: string;
  /** Đích của tài nguyên link/video bên ngoài. */
  externalUrl?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  modifiedAt?: string;
  /** Đường dẫn tương đối trong userData/uth-materials nếu file đã tải về. */
  localPath?: string;
  downloadedAt?: string;
  /** Với thư mục: danh sách tệp con (kèm localPath nếu đã tải). */
  files?: LibraryAttachment[];
}

export type LibraryAssignmentStatus = 'new' | 'draft' | 'submitted' | 'graded' | 'unknown';

export interface LibraryAssignment {
  id: string;
  courseId: string;
  name: string;
  description?: string;
  dueAt?: string;
  openAt?: string;
  cutoffAt?: string;
  status: LibraryAssignmentStatus;
  submittedAt?: string;
  grade?: number | null;
  maxGrade?: number;
  attachments?: LibraryAttachment[];
  url?: string;
  sectionName?: string;
}

export interface LibraryQuiz {
  id: string;
  courseId: string;
  name: string;
  description?: string;
  openAt?: string;
  closeAt?: string;
  timeLimitMinutes?: number;
  attemptsAllowed?: number;
  attemptsUsed?: number;
  bestGrade?: number | null;
  maxGrade?: number;
  url?: string;
  sectionName?: string;
}

export type LibraryInboxKind = 'announcement' | 'forum';

export interface LibraryInboxItem {
  id: string;
  courseId: string;
  courseName?: string;
  forumId: string;
  discussionId?: string;
  forumName?: string;
  kind: LibraryInboxKind;
  subject: string;
  author?: string;
  postedAt?: string;
  excerpt?: string;
  bodyText?: string;
  url?: string;
  replies?: number;
  unread?: boolean;
}

export interface LibrarySyncSummary {
  at: string;
  partial: boolean;
  errors: string[];
  materials: number;
  files: number;
  downloadedFiles: number;
  downloadedBytes: number;
  assignments: number;
  quizzes: number;
  inbox: number;
  skippedFiles?: string[];
  sources?: {
    contents: boolean;
    assignments: boolean;
    quizzes: boolean;
    forums: boolean;
  };
  failedCourseIds?: string[];
}

export interface LearningLibrary {
  syncedAt: string;
  materials: LibraryMaterial[];
  assignments: LibraryAssignment[];
  quizzes: LibraryQuiz[];
  inbox: LibraryInboxItem[];
  sync: LibrarySyncSummary;
}

export interface LearningNote {
  id: string;
  title: string;
  body: string;
  courseId?: string;
  materialId?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  /** Đưa vào phiên ôn nhanh (thẻ ghi nhớ). */
  review?: boolean;
}

export interface LibraryMarks {
  read?: Record<string, string>;
  bookmarks?: Record<string, string>;
  /** Thông báo/diễn đàn đã đọc trên máy (không ghi ngược lên UTH). */
  inboxRead?: Record<string, string>;
}

export interface LearningSyncProgress {
  stage: 'courses' | 'contents' | 'files' | 'assignments' | 'quizzes' | 'forums' | 'done';
  message: string;
  done?: number;
  total?: number;
}

export interface LearningSyncResult {
  ok: boolean;
  status: 'synced' | 'partial' | 'need-login' | 'error' | 'not-desktop';
  message: string;
  library?: LearningLibrary;
}

export interface FocusSession {
  id: string;
  label: string;
  courseId?: string;
  materialId?: string;
  taskId?: string;
  minutes: number;
  startedAt: string;
  endedAt: string;
  source: 'pomodoro';
}

export interface SnapshotSync {
  at: string;
  partial: boolean;
  gradesAt: string | null;
  calendarAt: string | null;
  calendarOk: boolean;
  coursesTotal: number;
  coursesUpdated: number;
  coursesFailed: number;
  /** Những thay đổi đáng chú ý so với lần đồng bộ trước (chỉ khi đã có dữ liệu UTH trước đó). */
  changes?: SyncChange[];
}

export type SyncChangeKind =
  | 'grade-added'
  | 'grade-changed'
  | 'deadline-added'
  | 'deadline-moved'
  | 'deadline-removed'
  | 'course-added'
  | 'course-removed';

export interface SyncChange {
  id: string;
  kind: SyncChangeKind;
  text: string;
  courseId?: string;
  courseName?: string;
}

/** Báo cáo từng phần của một lần quét UTH; dùng để giữ dữ liệu cũ cho phần lỗi. */
export interface UthSyncReport {
  at: string;
  coursesTotal: number;
  coursesOk: string[];
  coursesFailed: string[];
  coursesEmpty: string[];
  calendarOk: boolean;
  calendarError?: string;
  profileOk: boolean;
}

/** Dữ liệu thô do Electron main gửi về sau khi quét courses.ut.edu.vn. */
export interface UthSyncPayload {
  source: 'uth';
  syncedAt: string;
  courses: Course[];
  tasks?: TaskItem[];
  profile?: Partial<StudentProfile>;
  warnings?: string[];
  report?: UthSyncReport;
}

export type DesktopSyncStatus = 'synced' | 'partial' | 'need-login' | 'error' | 'cancelled' | 'not-desktop';

export interface DesktopSyncResult {
  ok: boolean;
  status: DesktopSyncStatus;
  message: string;
  payload?: UthSyncPayload;
  /** need-login nhưng đã thử tự đăng nhập bằng tài khoản lưu và thất bại. */
  autoLoginFailed?: boolean;
}

export interface DesktopLoginResult {
  ok: boolean;
  status: 'logged-in' | 'cancelled' | 'error' | 'not-desktop';
  message: string;
  /** Chỉ dùng cho luồng nhập tài khoản: mật khẩu có được lưu mã hoá hay không. */
  saved?: boolean;
}

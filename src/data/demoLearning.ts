import type {
  FocusSession,
  LearningLibrary,
  LearningNote,
  LibraryAssignment,
  LibraryInboxItem,
  LibraryMarks,
  LibraryMaterial,
  LibraryQuiz,
  LibrarySyncSummary,
} from '../types';

function iso(now: Date, dayOffset: number, hour = 23, minute = 59): string {
  const date = new Date(now);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const DEMO_BASE = 'https://courses.ut.edu.vn/';

function material(
  courseId: string,
  id: string,
  name: string,
  kind: LibraryMaterial['kind'],
  source: string,
  sectionOrder: number,
  sectionName: string,
  extra: Partial<LibraryMaterial> = {},
): LibraryMaterial {
  return {
    id: `${courseId}-${id}`,
    courseId,
    sectionId: `${courseId}-s${sectionOrder}`,
    sectionName,
    sectionOrder,
    moduleId: id,
    name,
    kind,
    source,
    url: `${DEMO_BASE}course/view.php?id=${courseId}`,
    ...extra,
  };
}

function buildMaterials(): LibraryMaterial[] {
  return [
    material('ktct', '101', '01 · Giáo trình Kinh tế chính trị Mác – Lênin (Chương 1–2)', 'file', 'resource', 0, 'Chương 1 · Học thuyết giá trị', {
      fileName: 'GT_KTCT_Chuong_1-2.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2_460_000,
      modifiedAt: '2026-09-18T08:15:00.000Z',
      description: 'Giáo trình chương 1–2: học thuyết giá trị, hàng hoá và tiền tệ. Dùng để làm bài thuyết trình nhóm.',
    }),
    material('ktct', '102', 'Slide bài giảng tuần 3 · Hàng hoá và tiền tệ', 'file', 'resource', 0, 'Chương 1 · Học thuyết giá trị', {
      fileName: 'Slide_Tuan_3_Hang_hoa_tien_te.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1_820_000,
      modifiedAt: '2026-09-22T03:20:00.000Z',
    }),
    material('ktct', '103', 'Bài đọc thêm: Nguồn gốc và bản chất của tiền tệ', 'link', 'url', 0, 'Chương 1 · Học thuyết giá trị', {
      externalUrl: 'https://courses.ut.edu.vn/mod/url/view.php?id=803101',
      description: 'Bài đọc trên trang học liệu mở của UTH.',
    }),
    material('ktct', '104', 'Đề cương thuyết trình nhóm', 'file', 'resource', 1, 'Chương 2 · Học thuyết giá trị thặng dư', {
      fileName: 'De_cuong_thuyet_trinh_nhom.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 512_000,
      modifiedAt: '2026-10-02T09:00:00.000Z',
      description: 'Yêu cầu nội dung, thang điểm và thời lượng cho bài thuyết trình nhóm giữa kỳ.',
    }),
    material('mdt', '201', 'Slide Mạch điện tử · Chương 1: Diode bán dẫn', 'file', 'resource', 0, 'Chương 1 · Diode & mạch ứng dụng', {
      fileName: 'MDT_Chuong_1_Diode.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4_110_000,
      modifiedAt: '2026-09-16T02:00:00.000Z',
      description: 'Cấu tạo diode, đặc tuyến V–A, các mạch chỉnh lưu và mạch hạn chế biên độ.',
    }),
    material('mdt', '202', 'Đề bài tập mô phỏng LTspice', 'file', 'resource', 0, 'Chương 1 · Diode & mạch ứng dụng', {
      fileName: 'Bai_tap_mo_phong_LTspice.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 860_000,
      modifiedAt: '2026-09-21T07:30:00.000Z',
    }),
    material('mdt', '203', 'Video hướng dẫn mô phỏng mạch chỉnh lưu', 'video', 'url', 0, 'Chương 1 · Diode & mạch ứng dụng', {
      externalUrl: 'https://courses.ut.edu.vn/mod/url/view.php?id=803203',
      description: 'Video minh hoạ thao tác dựng mạch và đọc dạng sóng trong LTspice.',
    }),
    material('mdt', '204', 'Thư mục bài tập chương 2', 'folder', 'folder', 1, 'Chương 2 · Transistor BJT', {
      fileName: 'Bai_tap_chuong_2.zip',
      mimeType: 'application/zip',
      sizeBytes: 5_340_000,
      modifiedAt: '2026-10-06T10:10:00.000Z',
      description: 'Gồm 3 đề bài tập và file mô phỏng mẫu.',
      files: [
        {
          name: 'De_bai_1_Transistor.pdf',
          url: 'https://courses.ut.edu.vn/pluginfile.php/1/mod_folder/content/0/De_bai_1_Transistor.pdf',
          sizeBytes: 1_240_000,
          mimeType: 'application/pdf',
        },
        {
          name: 'De_bai_2_Mach_khuet_dai.pdf',
          url: 'https://courses.ut.edu.vn/pluginfile.php/1/mod_folder/content/0/De_bai_2_Mach_khuet_dai.pdf',
          sizeBytes: 980_000,
          mimeType: 'application/pdf',
        },
        {
          name: 'Mo_phong_transistor.asc',
          url: 'https://courses.ut.edu.vn/pluginfile.php/1/mod_folder/content/0/Mo_phong_transistor.asc',
          sizeBytes: 130_000,
          mimeType: 'application/octet-stream',
        },
      ],
    }),
    material('gt2', '301', 'Đề cương Giải tích 2', 'file', 'resource', 0, 'Chương 1 · Tích phân bội', {
      fileName: 'De_cuong_Giai_tich_2.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 640_000,
      modifiedAt: '2026-09-10T04:00:00.000Z',
      description: 'Chuẩn đầu ra, tài liệu tham khảo và cách tính điểm môn Giải tích 2.',
    }),
    material('gt2', '302', 'Video bài giảng: Tích phân bội hai', 'video', 'url', 0, 'Chương 1 · Tích phân bội', {
      externalUrl: 'https://courses.ut.edu.vn/mod/url/view.php?id=803302',
    }),
    material('gt2', '303', 'Ghi chú công thức tích phân bội', 'page', 'page', 0, 'Chương 1 · Tích phân bội', {
      description:
        'Đổi biến tổng quát: Jacobi J = ∂(x,y)/∂(u,v). Tích phân trong toạ độ cực: x = r cosφ, y = r sinφ, dxdy = r dr dφ. Khi đổi biến cần chia miền theo điều kiện của phép đổi biến.',
    }),
    material('vl', '401', 'Slide Vật lý đại cương · Dao động và sóng', 'file', 'resource', 0, 'Chương 1 · Dao động', {
      fileName: 'VL_Dao_dong_va_song.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3_240_000,
      modifiedAt: '2026-09-12T03:45:00.000Z',
    }),
    material('vl', '402', 'Hướng dẫn thí nghiệm 1', 'file', 'resource', 1, 'Thực hành', {
      fileName: 'Huong_dan_thi_nghiem_1.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1_180_000,
      modifiedAt: '2026-09-19T06:00:00.000Z',
    }),
    material('web', '501', 'Slide HTML/CSS cơ bản', 'file', 'resource', 0, 'Chương 1 · HTML & CSS', {
      fileName: 'HTML_CSS_co_ban.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2_960_000,
      modifiedAt: '2026-09-11T01:30:00.000Z',
    }),
    material('web', '502', 'Starter code cho đồ án cuối kỳ', 'link', 'url', 0, 'Chương 1 · HTML & CSS', {
      externalUrl: 'https://courses.ut.edu.vn/mod/url/view.php?id=803502',
      description: 'Repo GitHub mẫu kèm hướng dẫn chạy dự án.',
    }),
    material('web', '503', 'Đề bài đồ án cuối kỳ', 'file', 'resource', 1, 'Đồ án cuối kỳ', {
      fileName: 'De_bai_do_an_cuoi_ky.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 730_000,
      modifiedAt: '2026-10-09T02:00:00.000Z',
      description: 'Yêu cầu chức năng, tiêu chí chấm và mốc bảo vệ đồ án.',
    }),
    material('eng', '601', 'Writing test · Unit 4 – Topic list', 'file', 'resource', 0, 'Unit 4 · Writing & Speaking', {
      fileName: 'Writing_Unit_4_Topics.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 470_000,
      modifiedAt: '2026-09-25T07:00:00.000Z',
    }),
    material('eng', '602', 'Speaking test – Topic list', 'file', 'resource', 0, 'Unit 4 · Writing & Speaking', {
      fileName: 'Speaking_Test_Topics.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 330_000,
      modifiedAt: '2026-10-01T07:00:00.000Z',
    }),
  ];
}

function buildAssignments(now: Date): LibraryAssignment[] {
  const make = (
    id: string,
    courseId: string,
    name: string,
    dueDay: number,
    dueHour: number,
    dueMinute: number,
    status: LibraryAssignment['status'],
    extra: Partial<LibraryAssignment> = {},
  ): LibraryAssignment => ({
    id: `${courseId}-${id}`,
    courseId,
    name,
    dueAt: iso(now, dueDay, dueHour, dueMinute),
    status,
    url: `${DEMO_BASE}mod/assign/view.php?id=90${id}`,
    maxGrade: 10,
    ...extra,
  });

  return [
    make('701', 'ktct', 'Nộp bài thuyết trình nhóm', 4, 23, 59, 'new', {
      description: 'Nộp file slide + bản thuyết trình nhóm. Mỗi nhóm nộp một bản, ghi rõ danh sách thành viên.',
      sectionName: 'Chương 2 · Học thuyết giá trị thặng dư',
      openAt: iso(now, -3, 8, 0),
      cutoffAt: iso(now, 5, 23, 59),
    }),
    make('702', 'ktct', 'Nộp sản phẩm nhóm', 7, 23, 59, 'new', {
      description: 'Sản phẩm nhóm sau khi bảo vệ thuyết trình.',
      sectionName: 'Chương 2 · Học thuyết giá trị thặng dư',
      maxGrade: 10,
    }),
    make('703', 'mdt', 'Bài tập mô phỏng LTspice', 6, 19, 30, 'draft', {
      description: 'Vẽ mạch chỉnh lưu cầu, chụp dạng sóng ngõ ra và so sánh với tính toán lý thuyết.',
      sectionName: 'Chương 1 · Diode & mạch ứng dụng',
      attachments: [
        {
          name: 'De_bai_mo_phong_LTspice.pdf',
          sizeBytes: 860_000,
          mimeType: 'application/pdf',
        },
      ],
    }),
    make('704', 'gt2', 'Nộp bài tập nhóm', 0, 23, 59, 'new', {
      description: 'Nộp bài tập nhóm chương 1–2: bài 3, 5, 8. Nhóm trưởng nộp thay cả nhóm.',
      sectionName: 'Chương 1 · Tích phân bội',
      attachments: [
        { name: 'De_bai_tap_nhom.pdf', sizeBytes: 420_000, mimeType: 'application/pdf' },
      ],
    }),
    make('705', 'vl', 'Bài thí nghiệm', 2, 17, 0, 'submitted', {
      submittedAt: iso(now, -1, 16, 22),
      description: 'Báo cáo thí nghiệm 1 đã nộp. Chờ giảng viên chấm.',
      sectionName: 'Thực hành',
      grade: null,
      maxGrade: 10,
    }),
    make('706', 'web', 'Bài tập cá nhân', 1, 23, 59, 'submitted', {
      submittedAt: iso(now, -1, 20, 41),
      description: 'Trang giới thiệu cá nhân responsive bằng HTML/CSS thuần.',
      sectionName: 'Chương 1 · HTML & CSS',
      grade: null,
      maxGrade: 10,
    }),
    make('707', 'web', 'Đồ án cuối kỳ', 18, 23, 59, 'new', {
      description: 'Xây dựng ứng dụng web theo nhóm, có repo và báo cáo. Bảo vệ vào tuần 17–18.',
      sectionName: 'Đồ án cuối kỳ',
      attachments: [{ name: 'De_bai_do_an_cuoi_ky.pdf', sizeBytes: 730_000, mimeType: 'application/pdf' }],
      maxGrade: 10,
    }),
    make('708', 'eng', 'Writing test', -4, 8, 0, 'graded', {
      grade: 8.2,
      description: 'Bài viết 180–220 từ về môi trường học tập đại học.',
      sectionName: 'Unit 4 · Writing & Speaking',
      maxGrade: 10,
    }),
  ];
}

function buildQuizzes(now: Date): LibraryQuiz[] {
  const make = (
    id: string,
    courseId: string,
    name: string,
    openAt: string | undefined,
    closeAt: string | undefined,
    extra: Partial<LibraryQuiz> = {},
  ): LibraryQuiz => ({
    id: `${courseId}-${id}`,
    courseId,
    name,
    openAt,
    closeAt,
    url: `${DEMO_BASE}mod/quiz/view.php?id=80${id}`,
    maxGrade: 10,
    ...extra,
  });

  return [
    make('901', 'ktct', 'TEST 1', iso(now, -10, 8, 0), iso(now, -9, 23, 59), {
      timeLimitMinutes: 20,
      attemptsAllowed: 1,
      attemptsUsed: 1,
      bestGrade: 9.6,
      description: 'Trắc nghiệm 20 câu về học thuyết giá trị.',
    }),
    make('902', 'mdt', 'Quiz 1 · Diode bán dẫn', iso(now, -2, 8, 0), iso(now, 2, 23, 59), {
      timeLimitMinutes: 15,
      attemptsAllowed: 2,
      attemptsUsed: 0,
      description: 'Kiểm tra nhanh đặc tuyến V–A và các mạch diode ứng dụng.',
    }),
    make('903', 'gt2', 'Kiểm tra giữa kỳ', iso(now, -5, 8, 0), iso(now, 3, 23, 59), {
      timeLimitMinutes: 45,
      attemptsAllowed: 1,
      attemptsUsed: 0,
      description: 'Bài kiểm tra giữa kỳ: tích phân bội và tích phân đường.',
    }),
    make('904', 'web', 'Ôn tập HTML/CSS', iso(now, -7, 8, 0), iso(now, 12, 23, 59), {
      timeLimitMinutes: 15,
      attemptsAllowed: 3,
      attemptsUsed: 1,
      bestGrade: 8.5,
      description: 'Quiz tự luyện trước khi làm bài tập cá nhân.',
    }),
    make('905', 'eng', 'Writing test', iso(now, -6, 8, 0), iso(now, -4, 8, 0), {
      attemptsAllowed: 1,
      attemptsUsed: 1,
      bestGrade: 8.2,
    }),
    make('906', 'eng', 'Listening test', iso(now, -3, 8, 0), iso(now, 2, 8, 0), {
      timeLimitMinutes: 30,
      attemptsAllowed: 1,
      attemptsUsed: 0,
    }),
  ];
}

function buildInbox(now: Date): LibraryInboxItem[] {
  return [
    {
      id: 'ktct-news-1',
      courseId: 'ktct',
      courseName: 'Kinh tế chính trị Mác – Lênin',
      forumId: 'f-ktct',
      forumName: 'Thông báo môn học',
      discussionId: 'd-ktct-1',
      kind: 'announcement',
      subject: 'Nhắc nộp bài thuyết trình nhóm trước 23:59 thứ Năm',
      author: 'Giảng viên phụ trách',
      postedAt: iso(now, -1, 8, 12),
      excerpt:
        'Các nhóm lưu ý nộp đủ slide và bản thuyết trình. Đặt tên file theo mẫu: Nhóm_XX_KTCT_ThuyetTrinh.pdf.',
      unread: true,
      replies: 0,
      url: `${DEMO_BASE}mod/forum/view.php?id=800101`,
    },
    {
      id: 'mdt-news-1',
      courseId: 'mdt',
      courseName: 'Mạch điện tử',
      forumId: 'f-mdt',
      forumName: 'Thông báo môn học',
      discussionId: 'd-mdt-1',
      kind: 'announcement',
      subject: 'Bổ sung buổi thực hành LTspice tại phòng thí nghiệm',
      author: 'Giảng viên phụ trách',
      postedAt: iso(now, -1, 10, 5),
      excerpt:
        'Sáng thứ Sáu tuần này có buổi thực hành bổ sung. Mời cả lớp mang theo laptop đã cài LTspice.',
      unread: true,
      replies: 2,
      url: `${DEMO_BASE}mod/forum/view.php?id=800201`,
    },
    {
      id: 'gt2-forum-1',
      courseId: 'gt2',
      courseName: 'Giải tích 2',
      forumId: 'f-gt2',
      forumName: 'Hỏi đáp bài tập',
      discussionId: 'd-gt2-1',
      kind: 'forum',
      subject: 'Thắc mắc bài tập nhóm câu 5 (đổi biến toạ độ cực)',
      author: 'Nguyễn Hoàng Nam',
      postedAt: iso(now, -2, 14, 36),
      excerpt:
        'Ở câu 5, miền D có cần chia thành hai phần trước khi đổi biến không? Mình thử đổi trực tiếp thì kết quả lệch.',
      unread: true,
      replies: 3,
      url: `${DEMO_BASE}mod/forum/view.php?id=800301`,
    },
    {
      id: 'vl-news-1',
      courseId: 'vl',
      courseName: 'Vật lý đại cương',
      forumId: 'f-vl',
      forumName: 'Thông báo môn học',
      discussionId: 'd-vl-1',
      kind: 'announcement',
      subject: 'Lịch thí nghiệm nhóm 3 chuyển sang thứ Ba',
      author: 'Giảng viên phụ trách',
      postedAt: iso(now, -2, 9, 0),
      excerpt: 'Nhóm 3 làm thí nghiệm vào thứ Ba tuần sau. Nhóm trưởng xác nhận lại danh sách thành viên.',
      unread: false,
      replies: 0,
      url: `${DEMO_BASE}mod/forum/view.php?id=800401`,
    },
    {
      id: 'web-news-1',
      courseId: 'web',
      courseName: 'Lập trình web',
      forumId: 'f-web',
      forumName: 'Thông báo môn học',
      discussionId: 'd-web-1',
      kind: 'announcement',
      subject: 'Mở đăng ký topic đồ án cuối kỳ',
      author: 'Giảng viên phụ trách',
      postedAt: iso(now, -3, 11, 20),
      excerpt: 'Các nhóm đăng ký đề tài trên diễn đàn trước cuối tuần. Nhóm nào chưa có thành viên thì liên hệ lớp trưởng.',
      unread: false,
      replies: 1,
      url: `${DEMO_BASE}mod/forum/view.php?id=800501`,
    },
    {
      id: 'eng-news-1',
      courseId: 'eng',
      courseName: 'Tiếng Anh B1',
      forumId: 'f-eng',
      forumName: 'Thông báo môn học',
      discussionId: 'd-eng-1',
      kind: 'announcement',
      subject: 'Speaking test: chia khung giờ theo nhóm',
      author: 'Giảng viên phụ trách',
      postedAt: iso(now, -4, 15, 0),
      excerpt: 'Lịch speaking test từ 13:00 đến 17:00. Sinh viên đến trước 10 phút và mang thẻ sinh viên.',
      unread: true,
      replies: 0,
      url: `${DEMO_BASE}mod/forum/view.php?id=800601`,
    },
  ];
}

function buildNotes(now: Date): LearningNote[] {
  return [
    {
      id: 'note-1',
      title: 'Cách đổi biến trong tích phân bội',
      body:
        'Bước 1: xác định miền D và viết lại theo biến mới.\nBước 2: tính Jacobi J.\nBước 3: đổi cận, nhớ nhân |J|.\n\nVới toạ độ cực: x = r cosφ, y = r sinφ, dxdy = r dr dφ.\n\nCần hỏi lại câu 5 bài tập nhóm nếu miền không đối xứng.',
      courseId: 'gt2',
      materialId: 'gt2-303',
      tags: ['giữa kỳ', 'tích phân bội'],
      review: true,
      createdAt: iso(now, -2, 20, 0),
      updatedAt: iso(now, -1, 7, 30),
    },
    {
      id: 'note-2',
      title: 'Phân biệt diode thường và diode Zener',
      body:
        'Diode thường dẫn mạnh theo chiều thuận, chặn theo chiều ngược.\nDiode Zener làm việc ở vùng đánh thủng ngược để ổn định điện áp.\n\nNhớ kiểm tra công suất Zener: P = Vz × Iz.',
      courseId: 'mdt',
      materialId: 'mdt-201',
      tags: ['diode', 'mạch điện tử'],
      review: true,
      createdAt: iso(now, -3, 21, 15),
      updatedAt: iso(now, -1, 21, 15),
    },
    {
      id: 'note-3',
      title: 'Dàn ý thuyết trình nhóm KTCT',
      body:
        '1. Hàng hoá là gì? Hai thuộc tính.\n2. Lượng giá trị và nhân tố ảnh hưởng.\n3. Liên hệ với nền kinh tế số ở Việt Nam.\n\nPhân công: Tú phụ trách slide 1–5, bạn B làm phần 2, bạn C thuyết trình mở đầu.',
      courseId: 'ktct',
      materialId: 'ktct-104',
      tags: ['thuyết trình', 'nhóm'],
      review: false,
      createdAt: iso(now, -1, 22, 0),
      updatedAt: iso(now, -1, 22, 0),
    },
  ];
}

export function buildDemoLearning(now: Date): {
  library: LearningLibrary;
  notes: LearningNote[];
  libraryMarks: LibraryMarks;
  focusSessions: FocusSession[];
} {
  const materials = buildMaterials();
  const assignments = buildAssignments(now);
  const quizzes = buildQuizzes(now);
  const inbox = buildInbox(now);
  const sync: LibrarySyncSummary = {
    at: iso(now, 0, 21, 30),
    partial: false,
    errors: [],
    materials: materials.length,
    files:
      materials.filter((item) => item.kind === 'file' || item.kind === 'folder').length +
      materials.reduce((sum, item) => sum + (item.files?.length ?? 0), 0),
    downloadedFiles: 0,
    downloadedBytes: 0,
    assignments: assignments.length,
    quizzes: quizzes.length,
    inbox: inbox.length,
  };
  return {
    library: {
      syncedAt: sync.at,
      materials,
      assignments,
      quizzes,
      inbox,
      sync,
    },
    notes: buildNotes(now),
    libraryMarks: {
      read: { 'ktct-101': iso(now, -2, 10, 0), 'mdt-201': iso(now, -1, 15, 20) },
      bookmarks: { 'mdt-202': iso(now, -1, 16, 0), 'web-503': iso(now, -2, 9, 0) },
    },
    focusSessions: [
      {
        id: 'focus-1',
        label: 'Ôn lại Giữa kỳ 1',
        courseId: 'mdt',
        materialId: 'mdt-201',
        minutes: 25,
        startedAt: iso(now, 0, 20, 30),
        endedAt: iso(now, 0, 20, 55),
        source: 'pomodoro',
      },
      {
        id: 'focus-2',
        label: 'Đọc giáo trình KTCT chương 1',
        courseId: 'ktct',
        materialId: 'ktct-101',
        minutes: 50,
        startedAt: iso(now, 0, 19, 40),
        endedAt: iso(now, 0, 20, 30),
        source: 'pomodoro',
      },
      {
        id: 'focus-3',
        label: 'Luyện bài chương 3',
        courseId: 'gt2',
        materialId: 'gt2-303',
        minutes: 25,
        startedAt: iso(now, -1, 21, 10),
        endedAt: iso(now, -1, 21, 35),
        source: 'pomodoro',
      },
      {
        id: 'focus-4',
        label: 'Đọc ghi chú lý thuyết',
        courseId: 'ktct',
        materialId: 'ktct-102',
        minutes: 25,
        startedAt: iso(now, -1, 20, 5),
        endedAt: iso(now, -1, 20, 30),
        source: 'pomodoro',
      },
    ],
  };
}

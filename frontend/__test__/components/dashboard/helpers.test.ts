import {
  annRows,
  courseRows,
  lectureRows,
  notifRows,
  scheduleRows,
  sections,
  sid,
} from '../../../src/components/dashboard/helpers';
import type { Ctx } from '../../../src/components/ui';

const makeCtx = (role = 'STUDENT'): Ctx => ({
  user: { _id: 'u1', role, fullName: 'Test User' },
  child: { _id: 'c1', fullName: 'Child One' },
  reload: jest.fn(),
  flash: jest.fn(),
  openAttendance: jest.fn(),
  openLectureDetails: jest.fn(),
  openRevisionProgress: jest.fn(),
  openEvaluations: jest.fn(),
  openEvaluationManager: jest.fn(),
  openEvaluationCreator: jest.fn(),
});

const mockFetch = (payload: unknown) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => ({ success: true, data: payload }),
  } as Response);

beforeEach(() => {
  jest.restoreAllMocks();
});

describe('dashboard row helpers', () => {
  it('resolves the active student id for Parent and Student contexts', () => {
    expect(sid(makeCtx('STUDENT'))).toBe('u1');
    expect(sid(makeCtx('PARENT'))).toBe('c1');
  });

  it('builds lecture rows with role-appropriate actions', async () => {
    jest.spyOn(window, 'open').mockImplementation(() => null);
    const sheikhCtx = makeCtx('SHEIKH');
    const rows = lectureRows(sheikhCtx, [
      { _id: 'l1', topic: 'Tajweed', status: 'ONGOING', joinAvailable: true, startsAt: '2026-12-20T15:00:00Z' },
      { _id: 'l2', topic: 'Canceled', status: 'CANCELED', joinAvailable: false, startsAt: '2026-12-20T16:00:00Z' },
    ]);

    expect(rows[0].actions?.map((a) => a.label)).toEqual(['Join', 'Attendance', 'Details']);
    expect(rows[1].actions?.map((a) => a.label)).toEqual(['Details']);

    mockFetch({ meetLink: 'https://meet.test/l1' });
    await rows[0].actions![0].run();
    rows[0].actions![1].run();
    rows[0].actions![2].run();
    expect(sheikhCtx.openAttendance).toHaveBeenCalledWith('l1');
    expect(sheikhCtx.openLectureDetails).toHaveBeenCalledWith('l1');
  });

  it('builds schedule, course, and announcement rows', () => {
    const schedules = scheduleRows([
      { _id: 's1', dayOfWeek: 'Mon', startTime: '17:00', endTime: '18:00', course: { title: 'Hifz' }, classGroup: { groupName: 'A' }, sheikh: { fullName: 'Sheikh Ali' }, semester: 'Fall' },
      { _id: 's2', dayOfWeek: 'Tue', startTime: '18:00', endTime: '19:00' },
    ]);
    expect(schedules[0].title).toBe('Hifz — A');
    expect(schedules[1].title).toBe('Class');

    const courses = courseRows([
      { _id: 'c1', title: 'Quran', category: 'QURAN_MEMORIZATION', semester: 'Fall', branch: { name: 'Cairo' }, groups: [{ groupName: 'G1', currentEnrolled: 2, maxStudents: 10 }] },
      { _id: 'c2', title: 'Arabic', isActive: false },
    ]);
    expect(courses[0].badge).toBe('QURAN MEMORIZATION');
    expect(courses[1].badge).toBe('INACTIVE');

    const anns = annRows([
      { _id: 'a1', title: 'Notice', content: 'Hi', publishedAt: '2026-12-20T10:00:00Z', targetAudience: 'ALL' },
      { _id: 'a2', title: 'Draft', content: 'Hey', createdAt: '2026-12-19T10:00:00Z' },
    ]);
    expect(anns).toHaveLength(2);
  });

  it('builds notification rows with deep-link and mark-read actions', async () => {
    const openLec = jest.fn();
    const openRev = jest.fn();
    const openEval = jest.fn();
    const rows = notifRows(
      [
        { _id: 'n1', title: 'Lec', message: 'Soon', isRead: false, type: 'REMINDER', relatedEntity: { entityType: 'OnlineLecture', entityId: 'l1' } },
        { _id: 'n2', title: 'Rev', message: 'Due', isRead: true, relatedEntity: { entityType: 'RevisionRecord' } },
        { _id: 'n3', title: 'Eval', message: 'New', isRead: true, relatedEntity: { entityType: 'Evaluation' } },
      ],
      openLec,
      openRev,
      openEval,
    );

    rows[0].actions![0].run();
    mockFetch({});
    await rows[0].actions![1].run();
    rows[1].actions![0].run();
    rows[2].actions![0].run();

    expect(openLec).toHaveBeenCalledWith('l1');
    expect(openRev).toHaveBeenCalled();
    expect(openEval).toHaveBeenCalled();
  });
});

describe('dashboard section loaders', () => {
  it('loads Student schedule, achievements, and linked parents workflows', async () => {
    const ctx = makeCtx('STUDENT');
    mockFetch([{ _id: 's1', dayOfWeek: 'Mon', startTime: '17:00', endTime: '18:00' }]);
    const sched = await sections.Student.find((s) => s.nav === 'Schedule')!.load!(ctx);
    expect(sched).toHaveLength(1);

    mockFetch({
      balance: 30,
      recent: [
        { _id: 'p1', points: 20, reason: 'MEMORIZATION_TARGET', createdAt: '2026-12-20T00:00:00Z' },
        { _id: 'p2', points: -5, description: 'Adjustment', createdAt: '2026-12-20T00:00:00Z' },
      ],
    });
    const ach = await sections.Student.find((s) => s.nav === 'Achievements')!.load!(ctx);
    expect(ach[0].title).toBe('30 points');
    expect(ach[1].lead).toBe('+20');
    expect(ach[2].lead).toBe('-5');

    mockFetch([
      { linkId: 'lk1', status: 'PENDING', parent: { fullName: 'Father', email: 'f@b.com', phone: '123' } },
      { linkId: 'lk2', status: 'APPROVED', parent: { fullName: 'Mother', relationType: 'MOTHER' } },
    ]);
    const parents = await sections.Student.find((s) => s.nav === 'Linked parents')!.load!(ctx);
    mockFetch({});
    await parents[0].actions![0].run(); // Approve
    mockFetch({});
    await parents[0].actions![1].run(); // Reject

    jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await parents[1].actions![0].run(); // Unlink canceled
    mockFetch({});
    await parents[1].actions![0].run(); // Unlink confirmed
    expect(ctx.flash).toHaveBeenCalledTimes(3);
  });

  it('loads Parent and Sheikh section lists and triggers actions', async () => {
    const parentCtx = makeCtx('PARENT');
    mockFetch([
      { linkId: 'lk1', status: 'PENDING', student: { _id: 'c1', fullName: 'Omar', email: 'o@b.com', currentSemester: 'Fall' } },
      { linkId: 'lk2', status: 'APPROVED', student: { _id: 'c2', fullName: 'Ali', memorizationLevel: 'Juz 5' } },
    ]);
    const children = await sections.Parent.find((s) => s.nav === 'My children')!.load!(parentCtx);
    jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true).mockReturnValueOnce(true);
    await children[0].actions![0].run();
    mockFetch({});
    await children[0].actions![0].run();
    mockFetch({});
    await children[1].actions![0].run();
    expect(parentCtx.reload).toHaveBeenCalledTimes(2);

    mockFetch([]);
    await sections.Parent.find((s) => s.nav === 'Schedules')!.load!(parentCtx);
    mockFetch([]);
    await sections.Parent.find((s) => s.nav === 'Announcements')!.load!(parentCtx);

    const sheikhCtx = makeCtx('SHEIKH');
    mockFetch([]);
    await sections.Sheikh.find((s) => s.nav === 'My classes')!.load!(sheikhCtx);
    mockFetch([{ _id: 'course1', title: 'Hifz', groups: [{ _id: 'g1', groupName: 'G1' }] }]);
    mockFetch([{ student: { _id: 'st1', fullName: 'Student One' } }]);
    const students = await sections.Sheikh.find((s) => s.nav === 'Students')!.load!(sheikhCtx);
    students[0].actions![0].run();
    students[0].actions![1].run();
    expect(sheikhCtx.openEvaluationCreator).toHaveBeenCalled();
    expect(sheikhCtx.openEvaluationManager).toHaveBeenCalled();

    mockFetch([]);
    await sections.Sheikh.find((s) => s.nav === 'Schedule')!.load!(sheikhCtx);
    mockFetch([]);
    await sections.Sheikh.find((s) => s.nav === 'Attendance')!.load!(sheikhCtx);
    const tip = await sections.Sheikh.find((s) => s.nav === 'Evaluations')!.load!(sheikhCtx);
    expect(tip).toHaveLength(1);
  });
});

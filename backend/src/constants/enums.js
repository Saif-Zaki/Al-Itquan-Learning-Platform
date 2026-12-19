const freeze = (o) => Object.freeze({ ...o });
export const values = (o) => Object.values(o);

// ---- Class Diagram enumerations -------------------------------------------------------------
export const UserRole = freeze({ ADMIN: 'ADMIN', SHEIKH: 'SHEIKH', STUDENT: 'STUDENT', PARENT: 'PARENT' });
export const LectureStatus = freeze({
  SCHEDULED: 'SCHEDULED',
  ONGOING: 'ONGOING',
  COMPLETED: 'COMPLETED',
  RESCHEDULED: 'RESCHEDULED',
  CANCELED: 'CANCELED',
});
export const AttendanceStatus = freeze({ PRESENT: 'PRESENT', ABSENT: 'ABSENT', LATE: 'LATE', EXCUSED: 'EXCUSED' });

// ---- Types the diagram models as free-form String; constrained here from the Sequence Diagrams
export const NotificationType = freeze({
  LINK: 'LINK', // SD-05
  ASSIGNMENT: 'ASSIGNMENT', // SD-07
  SCHEDULE_CHANGE: 'SCHEDULE_CHANGE', // SD-11, SD-22
  ABSENCE: 'ABSENCE', // SD-15
  EVALUATION: 'EVALUATION', // SD-17
  REMINDER: 'REMINDER', // SD-20
  ANNOUNCEMENT: 'ANNOUNCEMENT', // SD-23
  REVISION_DUE: 'REVISION_DUE', // Added feature: Quran revision
  ACHIEVEMENT: 'ACHIEVEMENT', // Added feature: points / achievements
});
export const AnnouncementAudience = freeze({ ALL: 'ALL', STUDENTS: 'STUDENTS', SHEIKHS: 'SHEIKHS', PARENTS: 'PARENTS' });
export const DayOfWeek = freeze({
  SATURDAY: 'SATURDAY',
  SUNDAY: 'SUNDAY',
  MONDAY: 'MONDAY',
  TUESDAY: 'TUESDAY',
  WEDNESDAY: 'WEDNESDAY',
  THURSDAY: 'THURSDAY',
  FRIDAY: 'FRIDAY',
});
export const CourseCategory = freeze({
  QURAN_MEMORIZATION: 'QURAN_MEMORIZATION',
  TAJWEED: 'TAJWEED',
  TAFSIR: 'TAFSIR',
  ISLAMIC_STUDIES: 'ISLAMIC_STUDIES',
  ARABIC: 'ARABIC',
  OTHER: 'OTHER',
});
export const MaterialType = freeze({
  PDF: 'PDF',
  DOCUMENT: 'DOCUMENT',
  AUDIO: 'AUDIO',
  VIDEO: 'VIDEO',
  IMAGE: 'IMAGE',
  LINK: 'LINK',
  OTHER: 'OTHER',
});
export const EnrollmentStatus = freeze({ ACTIVE: 'ACTIVE', DROPPED: 'DROPPED', COMPLETED: 'COMPLETED' });
export const EvaluationType = freeze({
  RECITATION: 'RECITATION',
  MEMORIZATION: 'MEMORIZATION',
  TAJWEED: 'TAJWEED',
  QUIZ: 'QUIZ',
  EXAM: 'EXAM',
  ASSIGNMENT: 'ASSIGNMENT',
});
export const TajweedRating = freeze({
  EXCELLENT: 'EXCELLENT',
  GOOD: 'GOOD',
  FAIR: 'FAIR',
  NEEDS_IMPROVEMENT: 'NEEDS_IMPROVEMENT',
});
export const MemorizationLevel = freeze({
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  ADVANCED: 'ADVANCED',
  HAFIZ: 'HAFIZ',
});
export const AdminLevel = freeze({ SUPER: 'SUPER', STANDARD: 'STANDARD' });
export const RelationType = freeze({ FATHER: 'FATHER', MOTHER: 'MOTHER', GUARDIAN: 'GUARDIAN', OTHER: 'OTHER' });

// ---- Added features -------------------------------------------------------------------------
export const RevisionType = freeze({ SABQI: 'SABQI', MANZIL: 'MANZIL' }); // recent vs. long-term revision
export const RevisionStatus = freeze({ PLANNED: 'PLANNED', COMPLETED: 'COMPLETED', MISSED: 'MISSED' });
export const RevisionQuality = freeze({ EXCELLENT: 'EXCELLENT', GOOD: 'GOOD', FAIR: 'FAIR', WEAK: 'WEAK' });

export const PointsReason = freeze({
  ATTENDANCE_STREAK: 'ATTENDANCE_STREAK',
  MEMORIZATION_TARGET: 'MEMORIZATION_TARGET',
  REVISION_TARGET: 'REVISION_TARGET',
  MANUAL_ADJUSTMENT: 'MANUAL_ADJUSTMENT',
});

export const AuditSeverity = freeze({ INFO: 'INFO', WARNING: 'WARNING', CRITICAL: 'CRITICAL' });
export const AuditAction = freeze({
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DEACTIVATED: 'USER_DEACTIVATED',
  USER_REACTIVATED: 'USER_REACTIVATED',
  USER_DELETED: 'USER_DELETED',
  COURSE_CREATED: 'COURSE_CREATED',
  COURSE_UPDATED: 'COURSE_UPDATED',
  COURSE_DELETED: 'COURSE_DELETED',
  SHEIKH_ASSIGNED: 'SHEIKH_ASSIGNED',
  SHEIKH_UNASSIGNED: 'SHEIKH_UNASSIGNED',
  STUDENT_ENROLLED: 'STUDENT_ENROLLED',
  STUDENT_MOVED: 'STUDENT_MOVED',
  STUDENT_UNENROLLED: 'STUDENT_UNENROLLED',
  SCHEDULE_CREATED: 'SCHEDULE_CREATED',
  SCHEDULE_UPDATED: 'SCHEDULE_UPDATED',
  SCHEDULE_DELETED: 'SCHEDULE_DELETED',
  LECTURE_CREATED: 'LECTURE_CREATED',
  LECTURE_RESCHEDULED: 'LECTURE_RESCHEDULED',
  LECTURE_CANCELED: 'LECTURE_CANCELED',
  ATTENDANCE_RECORDED: 'ATTENDANCE_RECORDED',
  ATTENDANCE_CHANGED: 'ATTENDANCE_CHANGED',
  GRADE_CREATED: 'GRADE_CREATED',
  GRADE_CHANGED: 'GRADE_CHANGED',
  GRADE_DELETED: 'GRADE_DELETED',
  QURAN_PROGRESS_CHANGED: 'QURAN_PROGRESS_CHANGED',
  REVISION_CHANGED: 'REVISION_CHANGED',
  POINTS_ADJUSTED: 'POINTS_ADJUSTED',
  ANNOUNCEMENT_PUBLISHED: 'ANNOUNCEMENT_PUBLISHED',
  BRANCH_CREATED: 'BRANCH_CREATED',
  BRANCH_UPDATED: 'BRANCH_UPDATED',
  BRANCH_DELETED: 'BRANCH_DELETED',
});
export const AuditEntity = freeze({
  Branch: 'Branch',
  User: 'User',
  Course: 'Course',
  ClassGroup: 'ClassGroup',
  CourseAssignment: 'CourseAssignment',
  Enrollment: 'Enrollment',
  Schedule: 'Schedule',
  OnlineLecture: 'OnlineLecture',
  AttendanceRecord: 'AttendanceRecord',
  Evaluation: 'Evaluation',
  QuranProgress: 'QuranProgress',
  RevisionRecord: 'RevisionRecord',
  PointsTransaction: 'PointsTransaction',
  Announcement: 'Announcement',
});

// Array forms for Mongoose `enum:`
export const USER_ROLES = values(UserRole);
export const LECTURE_STATUSES = values(LectureStatus);
export const ATTENDANCE_STATUSES = values(AttendanceStatus);
export const NOTIFICATION_TYPES = values(NotificationType);
export const ANNOUNCEMENT_AUDIENCES = values(AnnouncementAudience);
export const DAYS_OF_WEEK = values(DayOfWeek);
export const COURSE_CATEGORIES = values(CourseCategory);
export const MATERIAL_TYPES = values(MaterialType);
export const ENROLLMENT_STATUSES = values(EnrollmentStatus);
export const EVALUATION_TYPES = values(EvaluationType);
export const TAJWEED_RATINGS = values(TajweedRating);
export const MEMORIZATION_LEVELS = values(MemorizationLevel);
export const ADMIN_LEVELS = values(AdminLevel);
export const RELATION_TYPES = values(RelationType);
export const REVISION_TYPES = values(RevisionType);
export const REVISION_STATUSES = values(RevisionStatus);
export const REVISION_QUALITIES = values(RevisionQuality);
export const POINTS_REASONS = values(PointsReason);
export const AUDIT_SEVERITIES = values(AuditSeverity);
export const AUDIT_ACTIONS = values(AuditAction);
export const AUDIT_ENTITIES = values(AuditEntity);

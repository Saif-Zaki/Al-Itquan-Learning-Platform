// Import order matters only for discriminators: User must be registered before its subclasses.
import User from './User.js';
import Admin from './Admin.js';
import Sheikh from './Sheikh.js';
import Student from './Student.js';
import Parent from './Parent.js';
import Course from './Course.js';
import ClassGroup from './ClassGroup.js';
import CourseAssignment from './CourseAssignment.js';
import Enrollment from './Enrollment.js';
import ParentChildLink from './ParentChildLink.js';
import CourseMaterial from './CourseMaterial.js';
import Schedule from './Schedule.js';
import OnlineLecture from './OnlineLecture.js';
import AttendanceRecord from './AttendanceRecord.js';
import Evaluation from './Evaluation.js';
import QuranProgress from './QuranProgress.js';
import Announcement from './Announcement.js';
import Notification from './Notification.js';
import RevisionRecord from './RevisionRecord.js';
import AuditLog from './AuditLog.js';
import PointsTransaction from './PointsTransaction.js';
import Branch from './Branch.js';

export {
  Branch,
  User, Admin, Sheikh, Student, Parent,
  Course, ClassGroup, CourseAssignment, Enrollment, ParentChildLink, CourseMaterial,
  Schedule, OnlineLecture, AttendanceRecord, Evaluation, QuranProgress,
  Announcement, Notification,
  RevisionRecord, AuditLog, PointsTransaction,
};

/** Models that own a collection (discriminators Admin/Sheikh/Student/Parent share `users`). */
export const collectionModels = [
  Branch, User, Course, ClassGroup, CourseAssignment, Enrollment, ParentChildLink, CourseMaterial, Schedule,
  OnlineLecture, AttendanceRecord, Evaluation, QuranProgress, Announcement, Notification,
  RevisionRecord, AuditLog, PointsTransaction,
];

import AppError from '../utils/AppError.js';
import { CourseMaterial, Course, CourseAssignment, Enrollment } from '../models/index.js';
import { removeStoredFile, resolveStoredPath, describeUploadedFile } from '../middleware/upload.js';
import { MaterialType, UserRole } from '../constants/enums.js';

/** Upload/manage rights: the uploader's Sheikh must be assigned to the course (isAssignedTo), Admin always. */
async function assertCanManageCourse(user, courseId) {
  if (user.role === UserRole.ADMIN) return;
  if (user.role !== UserRole.SHEIKH || !(await CourseAssignment.isAssigned(user._id, courseId))) {
    throw new AppError('You are not assigned to this course', 403);
  }
}

/** View/download rights: enrolled students (isEnrolled), assigned Sheikhs and Admins. Parents are excluded (FR-15). */
async function assertCanViewCourse(user, courseId) {
  if (user.role === UserRole.ADMIN) return;
  if (user.role === UserRole.SHEIKH && (await CourseAssignment.isAssigned(user._id, courseId))) return;
  if (user.role === UserRole.STUDENT && (await Enrollment.isEnrolledInCourse(user._id, courseId))) return;
  throw new AppError('You do not have access to this course\'s materials', 403);
}

const publicShape = (m) => ({
  _id: m._id,
  course: m.course,
  title: m.title,
  description: m.description,
  fileType: m.fileType,
  fileName: m.fileName,
  mimeType: m.mimeType,
  fileSize: m.fileSize,
  uploadedBy: m.uploadedBy,
  uploadedAt: m.uploadedAt,
  isLink: m.fileType === MaterialType.LINK,
});

/** FR-14. `file` is the multer file (optional when `body.linkUrl` is provided). */
export async function uploadMaterial(user, courseId, body, file) {
  try {
    await assertCanManageCourse(user, courseId);
    const course = await Course.findById(courseId).select('isActive');
    if (!course) throw new AppError('Course not found', 404);
    if (!file && !body.linkUrl) throw new AppError('Attach a file or provide a link', 400);

    const fileFields = file
      ? describeUploadedFile(file)
      : { fileType: MaterialType.LINK, fileUrl: body.linkUrl, fileName: body.linkUrl };

    const material = await CourseMaterial.create({
      course: courseId,
      uploadedBy: user._id,
      title: body.title,
      description: body.description,
      ...fileFields,
    });
    return publicShape(material);
  } catch (err) {
    if (file) await removeStoredFile(`materials/${file.filename}`); // never keep orphaned uploads
    throw err;
  }
}

export async function listMaterials(user, courseId) {
  await assertCanViewCourse(user, courseId);
  const materials = await CourseMaterial.find({ course: courseId }).populate('uploadedBy', 'fullName').sort({ uploadedAt: -1 }).lean();
  return materials.map(publicShape);
}

async function loadManageable(user, materialId) {
  const material = await CourseMaterial.findById(materialId);
  if (!material) throw new AppError('Material not found', 404);
  await assertCanManageCourse(user, material.course);
  if (user.role === UserRole.SHEIKH && String(material.uploadedBy) !== String(user._id)) {
    throw new AppError('You can only manage materials you uploaded', 403);
  }
  return material;
}

export async function updateMaterial(user, materialId, data) {
  const material = await loadManageable(user, materialId);
  if (data.title !== undefined) material.title = data.title;
  if (data.description !== undefined) material.description = data.description;
  await material.save();
  return publicShape(material);
}

export async function deleteMaterial(user, materialId) {
  const material = await loadManageable(user, materialId);
  await material.deleteOne();
  if (material.fileType !== MaterialType.LINK) await removeStoredFile(material.fileUrl);
  return { deleted: true };
}

/** FR-15: returns what the controller needs to stream the file (or redirect for link materials). */
export async function getDownload(user, materialId) {
  const material = await CourseMaterial.findById(materialId);
  if (!material) throw new AppError('Material not found', 404);
  await assertCanViewCourse(user, material.course);

  if (material.fileType === MaterialType.LINK) return { redirectUrl: material.fileUrl };
  return { absolutePath: resolveStoredPath(material.fileUrl), downloadName: material.fileName ?? 'material', mimeType: material.mimeType };
}

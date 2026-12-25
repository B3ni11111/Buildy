import { BadRequestException, ForbiddenException, Injectable, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { BuildingsService } from '../buildings/buildings.service.js';
import {
  ALLOWED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  directKey,
  isDirectKeyOf,
  presignGet,
  presignPut,
  removeUploads,
  saveUpload,
  storedFile,
  type UploadedFileData,
} from '../uploads/uploads.js';
import { effectiveAdmin } from '../auth/request-context.js';

export type { UploadedFileData };
export { MAX_UPLOAD_BYTES } from '../uploads/uploads.js';

const DOC_SELECT = {
  id: true,
  buildingId: true,
  title: true,
  committeeOnly: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  uploadDate: true,
  uploader: { select: { id: true, name: true } },
} as const;

@Injectable()
export class DocsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly buildingsService: BuildingsService,
  ) {}

  /** Management sees every document; a resident sees the ones for everyone and their own. */
  async list(cognitoSub: string, buildingId: string) {
    const viewer = await this.buildingsService.requireMember(cognitoSub, buildingId);
    const manager = await this.buildingsService.isManager(viewer, buildingId);
    return this.prisma.doc.findMany({
      where: { buildingId, ...(manager ? {} : { OR: [{ committeeOnly: false }, { uploaderId: viewer.id }] }) },
      select: DOC_SELECT,
      orderBy: { uploadDate: 'desc' },
    });
  }

  async upload(cognitoSub: string, buildingId: string, file: UploadedFileData | undefined, title?: string, committeeOnly = false) {
    const user = await this.buildingsService.requireMember(cognitoSub, buildingId);
    if (committeeOnly && !(await this.buildingsService.isManager(user, buildingId))) throw new ForbiddenException('Only building management can share a document with the committee only');
    if (!file) throw new BadRequestException('No file uploaded');
    const src = await saveUpload(buildingId, file);

    const fallbackTitle = file.originalname.replace(/\.[^.]+$/, '');
    try {
      return await this.prisma.doc.create({
        data: {
          buildingId,
          uploaderId: user.id,
          title: title?.trim() || fallbackTitle,
          committeeOnly,
          src,
          fileName: file.originalname,
          mimeType: file.mimetype,
          sizeBytes: file.size,
        },
        select: DOC_SELECT,
      });
    } catch (err) {
      await removeUploads([src]);
      throw err;
    }
  }

  /**
   * Step 1 of a direct upload: a link the browser sends the file to. Lambda takes at most ~6 MB per
   * request, so bigger files go straight to S3.
   */
  async startDirectUpload(cognitoSub: string, buildingId: string, file: { fileName: string; mimeType: string; sizeBytes: number }) {
    const user = await this.buildingsService.requireMember(cognitoSub, buildingId);
    if (!ALLOWED_MIME_TYPES.has(file.mimeType)) throw new BadRequestException('This file type is not supported');
    if (file.sizeBytes > MAX_UPLOAD_BYTES) throw new PayloadTooLargeException('File too large');
    const key = directKey(buildingId, user.id, { originalname: file.fileName, mimetype: file.mimeType });
    return { key, url: await presignPut(key, file.mimeType) };
  }

  /** Step 2: the file is in the bucket. Checks what really arrived, then adds the document. */
  async finishDirectUpload(
    cognitoSub: string,
    buildingId: string,
    file: { key: string; fileName: string; title?: string; committeeOnly?: boolean },
  ) {
    const user = await this.buildingsService.requireMember(cognitoSub, buildingId);
    if (!isDirectKeyOf(file.key, buildingId, user.id)) throw new ForbiddenException('This is not your upload');
    if (await this.prisma.doc.findFirst({ where: { src: file.key }, select: { id: true } })) throw new BadRequestException('This file was already added');
    if (file.committeeOnly && !(await this.buildingsService.isManager(user, buildingId))) throw new ForbiddenException('Only building management can share a document with the committee only');
    const stored = await storedFile(file.key);
    if (!stored) throw new BadRequestException('The file did not arrive');
    try {
      if (stored.sizeBytes > MAX_UPLOAD_BYTES) throw new PayloadTooLargeException('File too large');
      if (!ALLOWED_MIME_TYPES.has(stored.mimeType)) throw new BadRequestException('This file type is not supported');
      return await this.prisma.doc.create({
        data: {
          buildingId,
          uploaderId: user.id,
          title: file.title?.trim() || file.fileName.replace(/\.[^.]+$/, ''),
          committeeOnly: file.committeeOnly ?? false,
          src: file.key,
          fileName: file.fileName,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
        },
        select: DOC_SELECT,
      });
    } catch (err) {
      await removeUploads([file.key]);
      throw err;
    }
  }

  /** A short-lived link to a doc's file, for members of its building only. */
  async file(cognitoSub: string, docId: string) {
    const doc = await this.prisma.doc.findUnique({ where: { id: docId } });
    if (!doc) throw new NotFoundException('Document not found');
    await this.buildingsService.requireMember(cognitoSub, doc.buildingId);
    return presignGet(doc.src, doc.mimeType);
  }

  /** The uploader (or an admin) renames a document and/or changes who can see it. */
  async rename(cognitoSub: string, docId: string, title?: string, committeeOnly?: boolean) {
    const doc = await this.requireUploaderOrAdmin(cognitoSub, docId);
    if (committeeOnly !== undefined) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { cognitoSub } });
      if (committeeOnly && !(await this.buildingsService.isManager(user, doc.buildingId))) throw new ForbiddenException('Only building management can share a document with the committee only');
    }
    return this.prisma.doc.update({
      where: { id: docId },
      data: { ...(title?.trim() ? { title: title.trim() } : {}), ...(committeeOnly !== undefined ? { committeeOnly } : {}) },
      select: DOC_SELECT,
    });
  }

  async remove(cognitoSub: string, docId: string) {
    const doc = await this.requireUploaderOrAdmin(cognitoSub, docId);
    await this.prisma.doc.delete({ where: { id: docId } });
    await removeUploads([doc.src]);
    return { ok: true };
  }

  /** Storage keys of every file in a building (docs and issue attachments). Read before the cascade delete. */
  async buildingFileKeys(buildingId: string) {
    const [docs, attachments] = await Promise.all([
      this.prisma.doc.findMany({ where: { buildingId }, select: { src: true } }),
      this.prisma.issueAttachment.findMany({ where: { issue: { buildingId } }, select: { src: true } }),
    ]);
    return [...docs, ...attachments].map((row) => row.src);
  }

  /** Deletes the given files from storage, key by key. */
  async removeFiles(keys: string[]) {
    await removeUploads(keys);
  }

  private async requireUploaderOrAdmin(cognitoSub: string, docId: string) {
    const doc = await this.prisma.doc.findUnique({
      where: { id: docId },
      include: { uploader: { select: { cognitoSub: true } } },
    });
    if (!doc) throw new NotFoundException('Document not found');
    // A former resident's doc (uploader null) can only be changed by an admin.
    if (doc.uploader?.cognitoSub !== cognitoSub) {
      const user = await this.prisma.user.findUnique({ where: { cognitoSub }, select: { isAdmin: true } });
      if (!effectiveAdmin(user)) throw new ForbiddenException('Only the uploader or an admin can change this document');
    }
    return doc;
  }
}

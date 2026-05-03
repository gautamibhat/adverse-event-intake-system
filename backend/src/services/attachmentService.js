import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { writeAuditLog } from './auditService.js';
import { getDraftCaseWithToken } from './caseService.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 5;
const MAX_TOTAL_UPLOAD_BYTES = MAX_FILE_SIZE_BYTES * MAX_FILES;
const DENIED_EXTENSIONS = new Set(['exe', 'sh', 'bat', 'cmd', 'js', 'mjs', 'html', 'svg', 'php', 'ps1']);
const ALLOWED_FILE_TYPES = Object.freeze({
  pdf: {
    extension: 'pdf',
    mimeType: 'application/pdf',
    signatures: [Buffer.from('%PDF-')]
  },
  png: {
    extension: 'png',
    mimeType: 'image/png',
    signatures: [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])]
  },
  jpg: {
    extension: 'jpg',
    mimeType: 'image/jpeg',
    signatures: [Buffer.from([0xff, 0xd8, 0xff])]
  }
});

function getUploadRoot() {
  return path.resolve(process.cwd(), env.uploadDir);
}

function sanitizeFileName(fileName = '') {
  return path.basename(fileName).replace(/[^\w.\- ]+/g, '_').replace(/^\.+/, '').trim();
}

function getExtension(fileName = '') {
  const extension = path.extname(fileName).slice(1).toLowerCase();
  return extension === 'jpeg' ? 'jpg' : extension;
}

function hasSignature(buffer, signatures = []) {
  return signatures.some((signature) =>
    buffer.length >= signature.length &&
    buffer.subarray(0, signature.length).equals(signature)
  );
}

function getSafeStoragePath(uploadRoot, storageKey) {
  const filePath = path.resolve(uploadRoot, storageKey);
  const relativePath = path.relative(uploadRoot, filePath);

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    throw new AppError('Attachment storage path is invalid', 400);
  }

  return filePath;
}

export function validateAttachmentFile(file) {
  if (!file?.buffer?.length) {
    throw new AppError('Uploaded file is empty', 400);
  }

  if (file.buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError('Attachment exceeds the 5MB file size limit', 400);
  }

  const fileName = sanitizeFileName(file.fileName);

  if (!fileName) {
    throw new AppError('Attachment filename is required', 400);
  }

  const rawExtension = path.extname(fileName).slice(1).toLowerCase();
  const extension = rawExtension === 'jpeg' ? 'jpg' : rawExtension;
  const mimeType = String(file.mimeType || '').toLowerCase();
  const fileType = ALLOWED_FILE_TYPES[extension];

  if (DENIED_EXTENSIONS.has(rawExtension) || DENIED_EXTENSIONS.has(extension)) {
    throw new AppError('Attachment file type is not allowed', 400);
  }

  if (!fileType) {
    throw new AppError('Attachment file type is not allowed', 400);
  }

  if (mimeType !== fileType.mimeType) {
    throw new AppError('Attachment MIME type is not allowed', 400);
  }

  if (!hasSignature(file.buffer, fileType.signatures)) {
    throw new AppError('Attachment file content does not match its declared type', 400);
  }

  return {
    fileName,
    extension: fileType.extension,
    mimeType: fileType.mimeType
  };
}

function serializeAttachment(attachment) {
  return {
    id: attachment._id?.toString?.() || attachment.id || '',
    fileName: attachment.fileName,
    fileType: attachment.fileType,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    category: attachment.category,
    description: attachment.description,
    uploadedBy: attachment.uploadedBy,
    uploadedAt: attachment.uploadedAt,
    createdAt: attachment.createdAt,
    updatedAt: attachment.updatedAt
  };
}

function parseContentDisposition(value = '') {
  const result = {};

  value.split(';').forEach((part) => {
    const [rawKey, ...rawValue] = part.trim().split('=');
    const key = rawKey?.trim();

    if (!key) {
      return;
    }

    result[key] = rawValue.join('=').replace(/^"|"$/g, '');
  });

  return result;
}

function parseHeaders(headerText = '') {
  return headerText.split('\r\n').reduce((headers, line) => {
    const separatorIndex = line.indexOf(':');

    if (separatorIndex === -1) {
      return headers;
    }

    headers[line.slice(0, separatorIndex).trim().toLowerCase()] = line
      .slice(separatorIndex + 1)
      .trim();
    return headers;
  }, {});
}

async function readRequestBuffer(req) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    totalBytes += chunk.length;

    if (totalBytes > MAX_TOTAL_UPLOAD_BYTES + 1024 * 1024) {
      throw new AppError('Upload request is too large', 413);
    }

    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

export async function parseMultipartRequest(req) {
  const contentType = req.headers['content-type'] || '';
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);

  if (!boundaryMatch) {
    throw new AppError('multipart/form-data boundary is required', 400);
  }

  const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
  const body = await readRequestBuffer(req);
  const fields = {};
  const files = [];
  let cursor = body.indexOf(boundary);

  while (cursor !== -1) {
    let partStart = cursor + boundary.length;

    if (body.slice(partStart, partStart + 2).toString() === '--') {
      break;
    }

    if (body.slice(partStart, partStart + 2).toString() === '\r\n') {
      partStart += 2;
    }

    const nextBoundary = body.indexOf(Buffer.from(`\r\n${boundary.toString()}`), partStart);

    if (nextBoundary === -1) {
      break;
    }

    const part = body.slice(partStart, nextBoundary);
    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));

    if (headerEnd !== -1) {
      const headers = parseHeaders(part.slice(0, headerEnd).toString('utf8'));
      const disposition = parseContentDisposition(headers['content-disposition']);
      const content = part.slice(headerEnd + 4);
      const fieldName = disposition.name;
      const fileName = disposition.filename;

      if (fieldName && fileName) {
        files.push({
          fieldName,
          fileName,
          mimeType: headers['content-type'] || 'application/octet-stream',
          buffer: content
        });
      } else if (fieldName) {
        fields[fieldName] = content.toString('utf8');
      }
    }

    cursor = body.indexOf(boundary, nextBoundary + 2);
  }

  return { fields, files };
}

export async function listConsumerAttachments(caseNumber = '', draftToken = '') {
  const caseDoc = await getDraftCaseWithToken(caseNumber, draftToken);
  return (caseDoc.attachments || []).map(serializeAttachment);
}

export async function addConsumerAttachments(caseNumber = '', draftToken = '', files = [], fields = {}) {
  const caseDoc = await getDraftCaseWithToken(caseNumber, draftToken);

  if (!files.length) {
    throw new AppError('At least one attachment file is required', 400);
  }

  if (files.length > MAX_FILES) {
    throw new AppError(`A maximum of ${MAX_FILES} attachments can be uploaded at once`, 400);
  }

  const uploadRoot = getUploadRoot();
  await fs.mkdir(uploadRoot, { recursive: true });

  const category = String(fields.category || 'supporting_document').trim().slice(0, 80) || 'supporting_document';
  const description = String(fields.description || '').trim().slice(0, 500);
  const savedAttachments = [];

  try {
    for (const file of files) {
      const validatedFile = validateAttachmentFile(file);

      const storageKey = `${caseDoc.casenumber}-${crypto.randomUUID()}.${validatedFile.extension}`;
      const targetPath = getSafeStoragePath(uploadRoot, storageKey);

      await fs.writeFile(targetPath, file.buffer, { flag: 'wx' });

      const attachment = {
        caseId: caseDoc._id,
        fileName: validatedFile.fileName,
        fileType: validatedFile.extension,
        mimeType: validatedFile.mimeType,
        sizeBytes: file.buffer.length,
        storageKey,
        storageUri: `local://attachments/${storageKey}`,
        description,
        uploadedBy: 'consumer',
        uploadedAt: new Date(),
        category
      };

      caseDoc.attachments.push(attachment);
      savedAttachments.push(attachment);
    }

    await caseDoc.save();
  } catch (error) {
    await Promise.allSettled(
      savedAttachments.map((attachment) =>
        fs.unlink(path.join(uploadRoot, attachment.storageKey))
      )
    );
    throw error;
  }

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'attachment_uploaded',
    metadata: {
      casenumber: caseDoc.casenumber,
      fileCount: savedAttachments.length
    }
  });

  return (caseDoc.attachments || []).map(serializeAttachment);
}

export async function deleteConsumerAttachment(caseNumber = '', attachmentId = '', draftToken = '') {
  const caseDoc = await getDraftCaseWithToken(caseNumber, draftToken);
  const attachment = caseDoc.attachments.id(attachmentId);

  if (!attachment) {
    throw new AppError('Attachment not found', 404);
  }

  const storageKey = attachment.storageKey;
  attachment.deleteOne();
  await caseDoc.save();

  if (storageKey) {
    await fs.unlink(path.join(getUploadRoot(), storageKey)).catch((error) => {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    });
  }

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'attachment_deleted',
    metadata: {
      casenumber: caseDoc.casenumber,
      attachmentId
    }
  });

  return (caseDoc.attachments || []).map(serializeAttachment);
}

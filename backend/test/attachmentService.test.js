import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAttachmentFile } from '../src/services/attachmentService.js';

const PDF_BYTES = Buffer.from('%PDF-1.7\n% test pdf\n');
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d
]);
const JPG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

function file(overrides = {}) {
  return {
    fileName: 'report.pdf',
    mimeType: 'application/pdf',
    buffer: PDF_BYTES,
    ...overrides
  };
}

test('valid PDF upload passes validation', () => {
  const result = validateAttachmentFile(file());

  assert.deepEqual(result, {
    fileName: 'report.pdf',
    extension: 'pdf',
    mimeType: 'application/pdf'
  });
});

test('valid image uploads pass validation', () => {
  assert.deepEqual(validateAttachmentFile(file({
    fileName: 'image.png',
    mimeType: 'image/png',
    buffer: PNG_BYTES
  })), {
    fileName: 'image.png',
    extension: 'png',
    mimeType: 'image/png'
  });

  assert.deepEqual(validateAttachmentFile(file({
    fileName: 'photo.jpeg',
    mimeType: 'image/jpeg',
    buffer: JPG_BYTES
  })), {
    fileName: 'photo.jpeg',
    extension: 'jpg',
    mimeType: 'image/jpeg'
  });
});

test('oversized file is rejected', () => {
  assert.throws(
    () => validateAttachmentFile(file({ buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 0x25) })),
    (error) =>
      error.statusCode === 400 &&
      error.message === 'Attachment exceeds the 5MB file size limit'
  );
});

test('unsupported extension is rejected', () => {
  assert.throws(
    () => validateAttachmentFile(file({
      fileName: 'payload.exe',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('MZ')
    })),
    (error) =>
      error.statusCode === 400 &&
      error.message === 'Attachment file type is not allowed'
  );
});

test('extension and actual content mismatch is rejected', () => {
  assert.throws(
    () => validateAttachmentFile(file({
      fileName: 'report.pdf',
      mimeType: 'application/pdf',
      buffer: PNG_BYTES
    })),
    (error) =>
      error.statusCode === 400 &&
      error.message === 'Attachment file content does not match its declared type'
  );
});

test('unsafe original filename is sanitized for metadata', () => {
  const result = validateAttachmentFile(file({
    fileName: '../../unsafe path/evil<script>.pdf'
  }));

  assert.equal(result.fileName, 'evil_script_.pdf');
  assert.equal(result.extension, 'pdf');
  assert.equal(result.mimeType, 'application/pdf');
});

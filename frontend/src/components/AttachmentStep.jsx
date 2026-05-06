import { useState } from 'react';
import { FORM_HELPER_TEXT, FORM_STATIC_LABELS, FORM_STATUS_MESSAGES, FORM_VALIDATION_MESSAGES } from '../constants/formText.js';
import { ATTACHMENT_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { COMMON_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { formatFileSize } from '../utils/formatters.js';

const FIELD_CONTROL_INPUT =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

export default function AttachmentStep({
  attachments = [],
  caseNumber,
  draftToken,
  values,
  pending,
  onEnsureDraft,
  onUploadAttachments,
  onDeleteAttachment,
  onAttachmentsChange
}) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [metadata, setMetadata] = useState({
    description: '',
    category: 'supporting_document'
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  async function handleUpload() {
    if (!selectedFiles.length) {
      setError(FORM_VALIDATION_MESSAGES.selectFileToUpload);
      return;
    }

    setUploading(true);
    setError('');
    setStatus(FORM_STATUS_MESSAGES.savingDraftBeforeUpload);

    try {
      const draft = await onEnsureDraft(values);
      setStatus(FORM_STATUS_MESSAGES.uploadingAttachments);
      const uploadedAttachments = await onUploadAttachments(
        draft.caseNumber,
        draft.draftToken,
        selectedFiles,
        metadata
      );

      onAttachmentsChange(uploadedAttachments);
      setSelectedFiles([]);
      setMetadata({ description: '', category: 'supporting_document' });
      setStatus(FORM_STATUS_MESSAGES.attachmentUploadComplete);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to upload attachment.');
      setStatus('');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(attachmentId) {
    if (!caseNumber || !draftToken) {
      setError(FORM_VALIDATION_MESSAGES.saveBeforeRemovingAttachments);
      return;
    }

    setUploading(true);
    setError('');
    setStatus(FORM_STATUS_MESSAGES.removingAttachment);

    try {
      const nextAttachments = await onDeleteAttachment(caseNumber, draftToken, attachmentId);
      onAttachmentsChange(nextAttachments);
      setStatus(FORM_STATUS_MESSAGES.attachmentRemoved);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove attachment.');
      setStatus('');
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-6 border-b border-border pb-4">
        <p className="text-sm font-medium text-muted-foreground">Optional</p>
        <h3 className="mt-1 text-lg font-semibold text-foreground">{FORM_STATIC_LABELS.supportingDocuments}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{FORM_HELPER_TEXT.supportingDocuments}</p>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {status}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
        <label className="flex flex-col space-y-1.5">
          <span className="text-sm font-medium text-foreground">{ATTACHMENT_TABLE_COLUMNS.file}</span>
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
            disabled={pending || uploading}
            multiple
            onChange={(event) => setSelectedFiles([...event.target.files])}
            type="file"
          />
        </label>

        <label className="flex flex-col space-y-1.5">
          <span className="text-sm font-medium text-foreground">{COMMON_LABELS.category}</span>
          <select
            className={FIELD_CONTROL_INPUT}
            disabled={pending || uploading}
            onChange={(event) => setMetadata((current) => ({ ...current, category: event.target.value }))}
            value={metadata.category}
          >
            <option value="supporting_document">Supporting document</option>
            <option value="prescription">Prescription</option>
            <option value="lab_report">Lab report</option>
            <option value="photo">Photo</option>
            <option value="discharge_summary">Discharge summary</option>
          </select>
        </label>

        <label className="flex flex-col space-y-1.5 md:col-span-2 xl:col-span-3">
          <span className="text-sm font-medium text-foreground">Description</span>
          <input
            className={FIELD_CONTROL_INPUT}
            disabled={pending || uploading}
            maxLength="500"
            onChange={(event) => setMetadata((current) => ({ ...current, description: event.target.value }))}
            placeholder={PLACEHOLDER_TEXT.optionalShortDescription}
            value={metadata.description}
          />
        </label>
      </div>

      {selectedFiles.length ? (
        <ul className="mt-6 space-y-2">
          {selectedFiles.map((file) => (
            <li className="rounded-lg border border-border bg-background px-4 py-3" key={`${file.name}-${file.size}`}>
              <span className="block text-sm font-medium text-foreground">{file.name}</span>
              <small className="mt-1 block text-xs text-muted-foreground">{file.type || 'Unknown type'} | {formatFileSize(file.size)} | Ready to upload</small>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end">
        <button
          className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending || uploading || !selectedFiles.length}
          onClick={handleUpload}
          type="button"
        >
          {uploading ? 'Working...' : caseNumber ? 'Upload attachments' : 'Save draft and upload'}
        </button>
      </div>

      <div className="mt-6 min-h-0 flex-1 overflow-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className="min-w-[48rem] table-fixed border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-card text-xs uppercase tracking-wide shadow-[inset_0_-1px_0_0_rgb(var(--rgb-border))]">
            <tr>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.file}</th>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.type}</th>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.size}</th>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.category}</th>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.status}</th>
              <th className="whitespace-nowrap px-5 py-4 text-center font-semibold text-muted-foreground">{ATTACHMENT_TABLE_COLUMNS.remove}</th>
            </tr>
          </thead>
          <tbody>
            {attachments.map((attachment) => (
              <tr className="hover:bg-muted/50" key={attachment.id || attachment.fileName}>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">{attachment.fileName}</td>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">{attachment.mimeType || attachment.fileType || '-'}</td>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">{formatFileSize(attachment.sizeBytes)}</td>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">{attachment.category || '-'}</td>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">{FORM_STATIC_LABELS.uploaded}</td>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground">
                  <button
                    className="inline-flex h-9 items-center rounded-lg border border-primary/40 px-3 text-sm font-medium text-primary hover:bg-primary/10"
                    disabled={pending || uploading}
                    onClick={() => handleDelete(attachment.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {attachments.length ? null : (
              <tr>
                <td className="break-words border-b border-border px-5 py-4 text-center align-middle text-sm text-foreground" colSpan="6">No attachments uploaded.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

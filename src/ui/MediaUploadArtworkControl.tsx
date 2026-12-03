import { useState, type ChangeEvent, type DragEvent, type RefObject } from 'react';
import styles from './media-upload-artwork-control.module.css';

type Props = {
  id: string;
  label: string;
  accept: string;
  formats: string;
  file: File | null;
  previewUrl: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  disabled: boolean;
  uploading: boolean;
  canConvertMask: boolean;
  uploadError: boolean;
  onFileSelected: (file: File | undefined) => void;
  onUpload: () => void;
  onConvertMask: () => void;
};

function formatFileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MiB` : `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}

function fileType(file: File): string {
  return file.type.replace('image/', '').toUpperCase() || file.name.split('.').at(-1)?.toUpperCase() || 'IMAGE';
}

export function MediaUploadArtworkControl({ id, label, accept, formats, file, previewUrl, inputRef, disabled, uploading,
  canConvertMask, uploadError, onFileSelected, onUpload, onConvertMask }: Props) {
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled && !uploading) onFileSelected(event.dataTransfer.files[0]);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    onFileSelected(event.currentTarget.files?.[0]);
    event.currentTarget.value = '';
  }

  return <section className={styles.control} aria-label={`${label} upload`}>
    <input
      ref={inputRef}
      className={styles.fileInput}
      id={`${id}-file`}
      type="file"
      accept={accept}
      onChange={handleInputChange}
      disabled={disabled || uploading}
      aria-invalid={uploadError}
      aria-describedby={uploadError ? `${id}-upload-error` : `${id}-upload-hint`}
    />
    <label
      className={styles.dropTarget}
      htmlFor={`${id}-file`}
      data-dragging={dragging || undefined}
      data-has-file={Boolean(file)}
      aria-label={`${label}: choose or drop an image`}
      onDragEnter={event => { event.preventDefault(); if (!disabled && !uploading) setDragging(true); }}
      onDragOver={event => { event.preventDefault(); if (!disabled && !uploading) setDragging(true); }}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {file && previewUrl
        ? <img className={styles.selectedPreview} src={previewUrl} alt="" />
        : <span className={styles.uploadGlyph} aria-hidden="true">↥</span>}
      <span className={styles.dropCopy}>
        <strong>{file?.name ?? 'Drop artwork here'}</strong>
        <small>{file ? `${fileType(file)} · ${formatFileSize(file.size)}` : 'or browse from your device'}</small>
      </span>
      <span className={styles.browseAction}>{file ? 'Change image' : 'Choose image'}</span>
    </label>
    <div className={styles.uploadFooter}>
      <div className={styles.fileSpecs} id={`${id}-upload-hint`}>
        {formats.replace(/,?\s+or\s+/i, ', ').split(/\s*,\s*/).filter(Boolean).map(format => <span key={format}>{format}</span>)}
        <small>12 MiB max · added to vault on upload</small>
      </div>
      <div className={styles.actions}>
        {canConvertMask && <button className="button button-quiet" type="button" onClick={onConvertMask} disabled={disabled || uploading} aria-describedby={`${id}-upload-hint`}>Convert to alpha mask</button>}
        <button className="button button-primary" type="button" onClick={onUpload} disabled={!file || disabled || uploading} aria-describedby={`${id}-upload-hint`}>
          {uploading ? 'Working…' : 'Upload to vault'}
        </button>
      </div>
    </div>
  </section>;
}

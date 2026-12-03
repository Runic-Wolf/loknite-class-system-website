import { useEffect, useRef, useState } from 'react';
import { ApiError, uploadMedia } from '../app/api';
import { checkArtwork, convertGrayscaleMask, loadSelectedArtwork, type ArtworkFileRole } from './artwork-files';
import { MediaUploadArtworkControl } from './MediaUploadArtworkControl';
import styles from './media-upload.module.css';

const maxFileSize = 12 * 1024 * 1024;
const imageFormatNames: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WebP',
};

type Props = {
  id: string;
  label: string;
  value: string;
  hint: string;
  presentation?: 'standard' | 'studio' | undefined;
  artworkRole?: ArtworkFileRole | undefined;
  accept?: string | undefined;
  maxLength?: number | undefined;
  error?: string | undefined;
  disabled?: boolean | undefined;
  onChange: (path: string) => void;
  onUploadingChange?: ((uploading: boolean) => void) | undefined;
  onPreviewChange?: ((url: string | null) => void) | undefined;
  onOpenFilePickerChange?: ((open: (() => void) | null) => void) | undefined;
};

function mediaUrl(path: string): string {
  return `/media/${path.split('/').map(encodeURIComponent).join('/')}`;
}

function acceptedFormatLabel(accept: string): string {
  const formats = accept.split(',').map(type => type.trim()).filter(Boolean).map(type =>
    imageFormatNames[type] ?? (type.startsWith('.') ? type.slice(1).toUpperCase() : type.endsWith('/*') ? 'image' : ''),
  ).filter(Boolean);
  if (!formats.length) return 'a supported image format';
  if (formats.length === 1) return formats[0]!;
  if (formats.length === 2) return `${formats[0]} or ${formats[1]}`;
  return `${formats.slice(0, -1).join(', ')}, or ${formats.at(-1)}`;
}

function uploadError(error: unknown, formats: string): string {
  if (error instanceof ApiError && error.status === 403) return 'The team session is missing. Sign in again before uploading.';
  if (error instanceof ApiError && error.status === 422) return `The server rejected this image. Check that its contents match an accepted file type (${formats}), then upload it again.`;
  if (error instanceof ApiError && error.status === 413) return 'This image is larger than the server upload limit.';
  if (error instanceof Error) return error.message;
  return 'The image could not be uploaded. Try again.';
}

export function MediaUploadField({ id, label, value, hint, presentation = 'standard', artworkRole, accept = 'image/png,image/jpeg,image/webp', maxLength = 1024, error, disabled = false, onChange, onUploadingChange, onPreviewChange, onOpenFilePickerChange }: Props) {
  const formats = acceptedFormatLabel(accept);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const [uploadFailure, setUploadFailure] = useState('');
  const [canConvertMask, setCanConvertMask] = useState(false);
  const previewUrl = useRef<string | null>(null);

  useEffect(() => {
    onOpenFilePickerChange?.(() => input.current?.click());
    return () => onOpenFilePickerChange?.(null);
  }, [onOpenFilePickerChange]);

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function clearPreview() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = null;
    onPreviewChange?.(null);
  }

  async function upload() {
    if (!file || uploading || disabled) return;
    setUploading(true);
    onUploadingChange?.(true);
    setStatus(artworkRole ? 'Checking the selected image…' : 'Uploading artwork…');
    setUploadFailure('');
    setCanConvertMask(false);
    try {
      if (artworkRole) {
        if (!previewUrl.current) throw new Error('Choose the image again before uploading.');
        const issue = checkArtwork(await loadSelectedArtwork(previewUrl.current), artworkRole);
        if (issue) {
          setStatus('');
          setUploadFailure(issue.message);
          setCanConvertMask(issue.canConvert === true);
          return;
        }
        setStatus('Uploading artwork…');
      }
      const result = await uploadMedia(file);
      onChange(result.path);
      setFile(null);
      clearPreview();
      if (input.current) input.current.value = '';
      setStatus('Artwork uploaded and linked to this draft. Save the record to keep the change.');
    } catch (reason) {
      setStatus('');
      setUploadFailure(uploadError(reason, formats));
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  async function convertMask() {
    if (!canConvertMask || !file || !previewUrl.current || uploading || disabled) return;
    setUploading(true);
    onUploadingChange?.(true);
    setStatus('Converting brightness to transparency…');
    setUploadFailure('');
    try {
      const pixels = await convertGrayscaleMask(await loadSelectedArtwork(previewUrl.current));
      const filename = file.name.replace(/\.[^.]+$/, '') + '-alpha.png';
      selectFile(new File([pixels], filename, { type: 'image/png' }));
      if (pixels.size <= maxFileSize) setStatus('PNG mask ready. Upload it to link it to this draft.');
    } catch (reason) {
      setStatus('');
      setUploadFailure(uploadError(reason, formats));
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  function selectFile(selected: File | undefined) {
    clearPreview();
    setFile(null);
    setStatus('');
    setUploadFailure('');
    setCanConvertMask(false);
    if (!selected) return;
    if (selected.size > maxFileSize) {
      setUploadFailure('Choose an image up to 12 MiB.');
      if (input.current) input.current.value = '';
      return;
    }
    const allowedTypes = accept.split(',').map(type => type.trim()).filter(Boolean);
    if (!allowedTypes.includes(selected.type)) {
      setUploadFailure(`Choose a file in one of these formats: ${formats}.`);
      if (input.current) input.current.value = '';
      return;
    }
    setFile(selected);
    previewUrl.current = URL.createObjectURL(selected);
    onPreviewChange?.(previewUrl.current);
  }

  const pathInput = <input
    id={`${id}-path`}
    value={value}
    onChange={event => { selectFile(undefined); onChange(event.target.value); }}
    autoComplete="off"
    maxLength={maxLength}
    disabled={disabled || uploading}
    aria-invalid={Boolean(error)}
    aria-describedby={error ? `${id}-error` : `${id}-hint`}
  />;

  return <div className={`${styles.field} ${presentation === 'studio' ? styles.artworkField : ''}`}>
    {presentation === 'studio' ? <>
      <p className={styles.fieldLabel}>{label}</p>
      <MediaUploadArtworkControl
        id={id}
        label={label}
        accept={accept}
        formats={formats}
        file={file}
        previewUrl={previewUrl.current}
        inputRef={input}
        disabled={disabled}
        uploading={uploading}
        canConvertMask={canConvertMask}
        uploadError={Boolean(uploadFailure)}
        onFileSelected={selectFile}
        onUpload={() => void upload()}
        onConvertMask={() => void convertMask()}
      />
      <details className={styles.vaultPath}>
        <summary>Link an existing vault path</summary>
        <div><label htmlFor={`${id}-path`}>{label} path</label>{pathInput}</div>
      </details>
    </> : <>
      <label htmlFor={`${id}-path`}>{label}</label>
      {pathInput}
    </>}
    {value && <div className={styles.preview}>
      <img src={mediaUrl(value)} alt="" loading="lazy" />
      <code title={value}>{value}</code>
      <button className="button button-quiet" type="button" onClick={() => { selectFile(undefined); onChange(''); }} disabled={disabled || uploading}>Clear path</button>
    </div>}
    {presentation === 'standard' && <div className={styles.uploadRow}>
      <input
        ref={input}
        className={styles.fileInput}
        id={`${id}-file`}
        type="file"
        accept={accept}
        onChange={event => {
          selectFile(event.currentTarget.files?.[0]);
          event.currentTarget.value = '';
        }}
        disabled={disabled || uploading}
        aria-invalid={Boolean(uploadFailure)}
        aria-describedby={uploadFailure ? `${id}-upload-error` : `${id}-upload-hint`}
      />
      <label className="button button-quiet" htmlFor={`${id}-file`}>Choose artwork</label>
      <button className="button button-primary" type="button" onClick={() => void upload()} disabled={!file || disabled || uploading} aria-describedby={`${id}-upload-hint`}>
        {uploading ? 'Working…' : 'Upload to vault'}
      </button>
      {canConvertMask && <button className="button button-quiet" type="button" onClick={() => void convertMask()} disabled={disabled || uploading}>Convert to alpha mask</button>}
      {file && <span className={styles.fileName} title={file.name}>{file.name}</span>}
    </div>}
    {hint && <small id={`${id}-hint`}>{hint}</small>}
    {presentation === 'standard' && <small id={`${id}-upload-hint`}>{file ? 'File selected. Upload it to add it to the vault.' : `Choose an image first to enable upload. Accepted: ${formats} · up to 12 MiB. Uploads are stored immediately in the vault and remain there if this form is canceled.`}</small>}
    {error && <small id={`${id}-error`} className={styles.error} role="alert">{error}</small>}
    {status && <small className={styles.status} role="status" aria-live="polite">{status}</small>}
    {uploadFailure && <small id={`${id}-upload-error`} className={styles.error} role="alert">{uploadFailure}</small>}
  </div>;
}

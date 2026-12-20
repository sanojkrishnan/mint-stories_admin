import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useField, useFormikContext } from 'formik';
import { API_BASE_URL } from '../services/apiClient';
import { CatalogueField } from './ui/CatalogueField';

// Resolve API-relative paths against the backend instead of the admin origin.
function coverAddress(value?: string) {
  if (!value || value.startsWith('/placeholders/')) return;
  try {
    const api = new URL(API_BASE_URL, window.location.origin);
    const url = new URL(value, api);
    if (['https:', 'http:'].includes(url.protocol)) return url.href;
  } catch {
    return;
  }
}

// Display a saved cover or a temporary preview of the selected image.
export function DramaCover({ url, preview }: { url?: string; preview?: string }) {
  const [failed, setFailed] = useState<string>();
  const source = preview || coverAddress(url);

  // Keep broken images from disrupting the form or list layout.
  function hideBrokenImage() {
    setFailed(source);
  }

  return (
    <div className="grid h-full w-full place-items-center overflow-hidden rounded-lg bg-ink/5 text-xs text-ink/70">
      {source && failed !== source
        ? <img src={source} alt="Drama cover" className="h-full w-full object-cover" onError={hideBrokenImage} />
        : <span>{source ? 'Unavailable' : 'No cover'}</span>}
    </div>
  );
}

// Keep preview state separate for each aspect ratio.
export function CoverPicker({ featured = false }: { featured?: boolean }) {
  const { isSubmitting } = useFormikContext();
  const [field, meta, helpers] = useField<File | null>(featured ? 'featuredFile' : 'coverFile');
  const [url] = useField<string>(featured ? 'featuredCoverUrl' : 'coverUrl');
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  const file = field.value;

  // Release the previous preview on replacement or navigation.
  useEffect(() => {
    // Revoke only the URL belonging to this selection.
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  // Let Formik validate the selected file alongside the other fields.
  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setPreview(selected ? URL.createObjectURL(selected) : undefined);
    void helpers.setValue(selected);
  }

  // Restore the previous URL and allow picking the same file again.
  function cancelFile() {
    if (input.current) input.current.value = '';
    setPreview(undefined);
    void helpers.setValue(null);
  }

  return (
    <fieldset className="space-y-3" disabled={isSubmitting}>
      <legend className="text-sm font-semibold">{featured ? 'Featured banner (16:9)' : 'Series cover (9:16)'}</legend>
      <div className="flex flex-wrap items-center gap-4">
        <div className={featured ? 'h-[90px] w-40 shrink-0' : 'h-40 w-[90px] shrink-0'}><DramaCover url={url.value} preview={meta.error ? undefined : preview} /></div>
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          <input ref={input} type="file" aria-label={featured ? 'Choose featured banner' : 'Choose cover image'} accept="image/jpeg,image/png,image/webp"
            className="w-full file:mr-3 file:rounded-xl file:bg-primary file:px-4 file:py-2 file:text-white"
            onChange={chooseFile} />
          <p className="text-xs text-ink/70">{featured ? '16:9 landscape (1920 x 1080)' : '9:16 portrait (1080 x 1920)'} - JPEG, PNG or WebP · Up to 5 MiB and 25 megapixels</p>
          {meta.error && <p role="alert">{meta.error}</p>}
          {file && <button type="button" onClick={cancelFile} className="underline">Clear selection</button>}
        </div>
      </div>
      {!featured && !file && <CatalogueField name="coverUrl" label="Cover image URL" type="url" />}
    </fieldset>
  );
}

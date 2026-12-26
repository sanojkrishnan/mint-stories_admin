import { importCover, validCover } from '../services/coverImage';
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { LanguageField } from '../components/LanguageField';
import { CoverPicker } from '../components/DramaCover';
import * as yup from 'yup';
import { catalogueApi, catalogueError } from '../services/catalogueApi';
import type { Category, Drama } from '../types/admin';
import { CatalogueField } from '../components/ui/CatalogueField';
import { InlineNotice } from '../components/ui/InlineNotice';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeading } from '../components/ui/PageHeading';
import { PrimaryButton } from '../components/ui/PrimaryButton';

/** Convert comma-separated tags into unique, trimmed strings. */
function parseTags(input = '') {
  const tags = new Set<string>();
  for (const part of input.split(',')) {
    if (part.trim()) tags.add(part.trim());
  }
  return Array.from(tags);
}

/** Validate changed cover URLs while allowing existing seeded paths. */
function dramaSchema(drama?: Drama) {
  const language = yup.string().trim().max(40);
  const image = yup.mixed<File>().nullable()
    .test('type', 'Choose a JPEG, PNG or WebP image.',
      file => !file || ['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    .test('size', 'Choose a nonempty image up to 5 MiB.',
      file => !file || (file.size > 0 && file.size <= 5 * 1024 * 1024));
  return yup.object({
    title: yup.string().trim().required('Enter a title.').max(200),
    synopsis: yup.string().max(10000),
    coverFile: image.test('portrait', 'Use a 9:16 portrait image, such as 1080 x 1920.', file => validCover(file)),
    featuredFile: image.test('landscape', 'Use a 16:9 landscape image, such as 1920 x 1080.', file => validCover(file, true)),
    coverUrl: yup.string().trim().test('cover', 'Enter a full image URL, including https://.',
      // The seed uses relative paths which must be omitted from updates.
      (value, context) => !!context.parent.coverFile || !value || value === drama?.coverUrl ||
        /^https?:\/\/[^\s]+$/i.test(value) && URL.canParse(value)),
    tags: yup.string().test('length', 'Each tag can contain up to 60 characters.',
      // Apply the server limit to individual tags.
      (value) => parseTags(value).every(
        // Count characters after trimming.
        (tag) => tag.length <= 60)),
    language: drama?.language ? language.required('Existing languages cannot be cleared.') : language,
    status: yup.string().oneOf(['draft', 'published', 'hidden']).required(),
  });
}

/** Show the full set of active and inactive categories. */
function CategoryOptions({ categories }: { categories: Category[] }) {
  /** Bind each checkbox to its category identifier. */
  function renderOption(category: Category) {
    return (
      <label key={category._id} className="flex items-center gap-2 text-sm wrap-anywhere">
        <Field type="checkbox" className="size-4 shrink-0 accent-primary" name="categoryIds" value={category._id} />
        {category.name}{!category.isActive && ' (inactive)'}
      </label>
    );
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">Categories</legend>
      {categories.length ? categories.map(renderOption) : <p className="text-sm">No categories yet.</p>}
    </fieldset>
  );
}

/** Initialize the editor without exposing server-managed metadata. */
function dramaValues(drama?: Drama) {
  return {
    title: drama?.title ?? '',
    synopsis: drama?.synopsis ?? '',
    coverUrl: drama?.coverUrl ?? '',
    coverFile: null as File | null,
    featuredCoverUrl: drama?.featuredCoverUrl ?? '',
    featuredFile: null as File | null,
    categoryIds: drama?.categoryIds ?? [],
    tags: drama?.tags.join(', ') ?? '',
    language: drama?.language ?? '',
    status: drama?.status ?? 'draft',
  };
}

/** Load the category choices and the current drama when editing. */
export function DramaEditorPage() {
  const { dramaId } = useParams();
  const navigate = useNavigate();
  const categories = catalogueApi.useGetCategoriesQuery();
  const record = catalogueApi.useGetDramaByIdQuery(dramaId ?? '', { skip: !dramaId });
  const drama = dramaId ? record.currentData : undefined;
  const [saveDrama, save] = catalogueApi.useSaveDramaMutation();
  const [uploadCover, upload] = catalogueApi.useUploadCoverMutation();
  const [importing, setImporting] = useState(false);
  const [createdId, setCreatedId] = useState<string>();

  /** Submit only accepted fields, preserving unchanged seeded covers and optional languages. */
  async function submitDrama(input: ReturnType<typeof dramaValues>, form: FormikHelpers<ReturnType<typeof dramaValues>>) {
    upload.reset();
    const { coverFile, featuredFile, featuredCoverUrl: _preview, ...fields } = input;
    const coverUrl = input.coverUrl.trim();
    let file = coverFile;
    if (!file && coverUrl && coverUrl !== drama?.coverUrl) {
      setImporting(true);
      try { file = await importCover(coverUrl); }
      catch {
        form.setFieldError('coverUrl', 'Cannot import this image. Upload a 9:16 JPEG, PNG or WebP directly.');
        return;
      } finally { setImporting(false); }
    }
    const values = {
      ...fields,
      title: input.title.trim(),
      coverUrl: file || coverUrl === drama?.coverUrl ? undefined : coverUrl,
      tags: parseTags(input.tags),
      language: input.language.trim() || undefined,
    };
    const result = await saveDrama({ id: dramaId ?? createdId, values });
    if (!result.data) return;
    const id = result.data._id;
    if (!dramaId) setCreatedId(id);
    for (const [selection, featured] of [[file, false], [featuredFile, true]] as const) {
      if (!selection) continue;
      const uploaded = await uploadCover({ id, file: selection, featured });
      if (!uploaded.data) return;
    }
    navigate('/dramas', { replace: true });
  }

  const error = categories.error || record.error;
  if (error) return <InlineNotice>{catalogueError(error)} <button type="button" className="underline" onClick={() => {
    if (record.error) void record.refetch();
    if (categories.error) void categories.refetch();
  }}>Retry</button>  <Link to="/dramas" className="underline">Back to dramas</Link></InlineNotice>;
  if (!categories.data || (dramaId && !drama)) return <LoadingState />;

  const schema = dramaSchema(drama);

  return (
    <>
      <PageHeading title={drama ? 'Edit drama' : 'New drama'} description="Add story details and choose how this title appears in the catalogue." />
      <Formik key={dramaId ?? 'new'} initialValues={dramaValues(drama)} validationSchema={schema} onSubmit={submitDrama}>
        <Form noValidate className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
            <div className="space-y-5 rounded-2xl border border-ink/15 p-5">
              <CatalogueField name="title" label="Title" />
              <CatalogueField name="synopsis" label="Synopsis" as="textarea" />
              <CoverPicker />
              <CoverPicker featured />
              <CatalogueField name="tags" label="Tags (comma-separated)" />
            </div>
            <div className="space-y-5 rounded-2xl border border-ink/15 p-5">
              <CatalogueField name="status" label="Status" as="select">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </CatalogueField>
              <LanguageField />
              <CategoryOptions categories={categories.data} />
            </div>
          </div>
          {save.error && <InlineNotice>{catalogueError(save.error)}</InlineNotice>}
          {upload.error && <InlineNotice>Drama saved. Cover upload failed. {catalogueError(upload.error)}</InlineNotice>}
          <div className="flex justify-end gap-3">
            <Link className="secondary" to="/dramas">Cancel</Link>
            <PrimaryButton type="submit" busy={importing || save.isLoading || upload.isLoading}>Save drama</PrimaryButton>
          </div>
        </Form>
      </Formik>
    </>
  );
}

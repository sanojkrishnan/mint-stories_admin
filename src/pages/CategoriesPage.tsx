import { useAdminSearch } from '../services/useAdminSearch';
import { uniqueRows } from '../services/uniqueRows';
import { InfiniteScroll } from '../components/InfiniteScroll';
import { useState } from 'react';
import { Field, Form, Formik } from 'formik';
import * as yup from 'yup';
import { catalogueApi, catalogueError } from '../services/catalogueApi';
import type { Category } from '../types/admin';
import { CatalogueDialog, DeleteDialog } from '../components/ui/CatalogueDialog';
import { CatalogueField } from '../components/ui/CatalogueField';
import { InlineNotice } from '../components/ui/InlineNotice';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeading } from '../components/ui/PageHeading';
import { PrimaryButton } from '../components/ui/PrimaryButton';

const categorySchema = yup.object({
  name: yup.string().trim().required('Enter a name.').max(100),
  slug: yup.string().trim().lowercase().required('Enter a slug.').max(120)
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letters, numbers and single hyphens.'),
  sortOrder: yup.number().integer().min(0).max(Number.MAX_SAFE_INTEGER).required('Enter a sort order.'),
  isActive: yup.boolean().required(),
});

/** Creates or edits only the writable category fields. */
function CategoryEditor({ category, onDismiss }: { category?: Category; onDismiss: () => void }) {
  const [saveCategory, save] = catalogueApi.useSaveCategoryMutation();
  const { name, slug, sortOrder, isActive } = category ?? { name: '', slug: '', sortOrder: 0, isActive: true };

  /** Normalize the slug and keep the form open if saving fails. */
  async function submitCategory(input: yup.InferType<typeof categorySchema>) {
    const values = categorySchema.cast(input);
    const result = await saveCategory(category ? { id: category._id, values } : { values });
    if (result.data) onDismiss();
  }

  return (
    <CatalogueDialog title={category ? 'Edit category' : 'New category'} busy={save.isLoading} onDismiss={onDismiss}>
      <Formik initialValues={{ name, slug, sortOrder, isActive }} validationSchema={categorySchema} onSubmit={submitCategory}>
        <Form noValidate className="space-y-4">
          <CatalogueField name="name" label="Name" />
          <CatalogueField name="slug" label="Slug" />
          <CatalogueField name="sortOrder" label="Sort order" type="number" />
          <label className="flex items-center gap-2">
            <Field name="isActive" type="checkbox" className="size-4 accent-primary" /> Active
          </label>
          {save.error && <InlineNotice>{catalogueError(save.error)}</InlineNotice>}
          <div className="flex justify-end gap-3">
            <button type="button" className="secondary" disabled={save.isLoading} onClick={onDismiss}>Cancel</button>
            <PrimaryButton type="submit" busy={save.isLoading}>Save category</PrimaryButton>
          </div>
        </Form>
      </Formik>
    </CatalogueDialog>
  );
}

/** Lists categories with visibility controls and in-page editors. */
export function CategoriesPage() {
  const { search, setSearch, query } = useAdminSearch();
  const categories = catalogueApi.useGetCategoryPageInfiniteQuery(query ? '&q=' + encodeURIComponent(query) : '');
  const matches = uniqueRows(categories.currentData);
  const [deleteCategory, deletion] = catalogueApi.useDeleteCategoryMutation();
  const [editor, setEditor] = useState<Category | 'new'>();
  const [target, setTarget] = useState<Category>();

  /** Clear the selected category and any previous deletion error. */
  function dismissDeletion() {
    setTarget(undefined);
    deletion.reset();
  }

  /** Delete only the category named in the confirmation dialog. */
  async function confirmDeletion() {
    if (target && (await deleteCategory(target._id)).data) dismissDeletion();
  }

  /** Render one category with its sort position and actions. */
  function renderCategory(category: Category) {
    const { _id, name, slug, sortOrder } = category;
    return (
      <li key={_id} className="flex flex-wrap items-center gap-3 p-4">
        <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-bold" aria-label={`Order ${sortOrder}`}>{sortOrder}</span>
        <div className="min-w-36 flex-1 wrap-anywhere">
          <h2 className="font-semibold">{name}</h2>
          <p className="text-sm text-ink/70">{slug}</p>
        </div>
        <CategoryVisibility category={category} />
        <div className="flex gap-2">
          <button className="secondary"
            // Open the selected category.
            onClick={() => setEditor(category)}>Edit</button>
          <button className="secondary"
            // Request confirmation for this category.
            onClick={() => setTarget(category)}>Delete</button>
        </div>
      </li>
    );
  }

  return (
    <>
      <PageHeading title="Categories" description="Lower sort orders appear first. Inactive categories stay off the public list."
        action={<PrimaryButton
          // Open an empty category editor.
          onClick={() => setEditor('new')}>New category</PrimaryButton>} />
      <input type="search" className="control mb-5" maxLength={200} value={search}
        placeholder="Search category names and slugs" aria-label="Search categories"
        onChange={event => setSearch(event.target.value)} />
      {categories.isFetching && !matches && <LoadingState />}
      {categories.error && !categories.isFetchNextPageError && <InlineNotice>{catalogueError(categories.error)} <button className="underline" onClick={() => categories.refetch()}>Retry</button></InlineNotice>}
      {matches && (
        <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/15">
          {matches.length === 0 && <li className="p-6">{query ? 'No matching categories.' : 'No categories yet.'}</li>}
          {matches.map(renderCategory)}
        </ul>
      )}
      {matches && <InfiniteScroll count={matches.length} total={categories.currentData?.pages[0]?.total}
        more={categories.hasNextPage} loading={categories.isFetching} failed={!!categories.error} load={categories.fetchNextPage} />}
      {editor && <CategoryEditor category={editor === 'new' ? undefined : editor}
        // Return to the category list.
        onDismiss={() => setEditor(undefined)} />}
      {target && <DeleteDialog name={target.name} busy={deletion.isLoading} onDismiss={dismissDeletion}
        error={deletion.error && catalogueError(deletion.error)} onConfirm={confirmDeletion} />}
    </>
  );
}

// Keep each row's pending change and any error local to its checkbox.
function CategoryVisibility({ category }: { category: Category }) {
  const [save, change] = catalogueApi.useSaveCategoryMutation();
  const { _id, name, isActive } = category;
  return <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" checked={isActive} aria-label={'Active: ' + name} className="size-4 accent-primary"
      disabled={change.isLoading} onChange={() => void save({ id: _id, values: { isActive: !isActive } })} />
    {change.isLoading ? 'Saving...' : isActive ? 'Active' : 'Inactive'}
    {change.error && <InlineNotice>{catalogueError(change.error)}</InlineNotice>}
  </label>;
}

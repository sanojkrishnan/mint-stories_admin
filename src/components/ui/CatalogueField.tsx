import { ErrorMessage, Field } from 'formik';
import type { ReactNode } from 'react';

/** Pairs a labelled Formik input with its validation feedback. */
export function CatalogueField({ name, label, type = 'text', as = 'input', children }: {
  name: string;
  label: string;
  type?: string;
  as?: 'input' | 'textarea' | 'select';
  children?: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <Field className="control mt-2" name={name} as={as} type={as === 'input' ? type : undefined}>
        {children}
      </Field>
      <ErrorMessage name={name} component="span" className="mt-1 block text-sm font-normal" />
    </label>
  );
}

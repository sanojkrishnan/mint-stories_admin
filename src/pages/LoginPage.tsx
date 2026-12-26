import type { ChangeEvent } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearLoginError, submitLogin } from '../features/auth/authSlice';
import { InlineNotice } from '../components/ui/InlineNotice';
import { PrimaryButton } from '../components/ui/PrimaryButton';

interface LoginValues {
  email: string;
  password: string;
}

const loginSchema = Yup.object({
  email: Yup.string().email('Enter a valid email address.').required('Email is required.'),
  password: Yup.string().required('Password is required.'),
});

/** Displays the admin sign-in form and reports invalid or expired sessions. */
export function LoginPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { session, status, error } = useAppSelector((state) => state.auth);

  if (session) return <Navigate to="/" replace />;

  /** Submits validated credentials and opens the dashboard after successful login. */
  async function handleSubmit(values: LoginValues) {
    const result = await dispatch(submitLogin(values));
    if (submitLogin.fulfilled.match(result)) {
      navigate('/', { replace: true });
    }
  }

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative flex min-h-[34vh] flex-col justify-between overflow-hidden bg-primary px-7 py-8 text-white sm:px-12 lg:min-h-screen lg:px-16 lg:py-14">
        <div className="absolute -right-20 -top-24 size-80 rounded-full border-[48px] border-white/10" />
        <div className="absolute -bottom-36 -left-20 size-96 rounded-full border-[64px] border-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-white text-xl font-black text-primary">M</div>
          <span className="text-lg font-bold tracking-tight">Mint Stories</span>
        </div>
        <div className="relative max-w-xl py-10 lg:py-0">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-white/75">Content studio</p>
          <h1 className="max-w-lg text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Every story, in good hands.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-white/85">
            A calm place to curate dramas, episodes, and the stories viewers love.
          </p>
        </div>
        <p className="relative hidden text-sm text-white/75 lg:block">Thoughtful stories start here.</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-sm font-semibold text-primary">Admin access</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-ink/70">Sign in to manage your Mint Stories catalogue.</p>
          </div>

          <Formik<LoginValues>
            initialValues={{ email: '', password: '' }}
            validationSchema={loginSchema}
            onSubmit={handleSubmit}
          >
            {({ errors, touched, isSubmitting, handleChange }) => (
              <Form className="space-y-5">
                {location.state?.unconfirmed && <InlineNotice>Signed out locally. The server could not confirm sign-out. Your token may remain valid until it expires.</InlineNotice>}
                {error && <InlineNotice>{error}</InlineNotice>}
                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-ink">Email address</span>
                  <Field
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@mintstories.com"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      dispatch(clearLoginError());
                      handleChange(event);
                    }}
                    className="min-h-12 w-full rounded-xl border border-ink/15 bg-white px-4 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  {touched.email && errors.email && <span className="block text-xs text-primary">{errors.email}</span>}
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-ink">Password</span>
                  <Field
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      dispatch(clearLoginError());
                      handleChange(event);
                    }}
                    className="min-h-12 w-full rounded-xl border border-ink/15 bg-white px-4 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  {touched.password && errors.password && <span className="block text-xs text-primary">{errors.password}</span>}
                </label>

                <PrimaryButton type="submit" busy={isSubmitting || status === 'loading'} className="w-full">
                  Sign in to workspace
                </PrimaryButton>
              </Form>
            )}
          </Formik>

          <p className="mt-8 text-center text-xs leading-5 text-ink/60">
            Admin access is reserved for authorized Mint Stories editors.
          </p>
        </div>
      </section>
    </main>
  );
}

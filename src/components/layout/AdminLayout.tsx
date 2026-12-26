import { useState } from 'react';
import { logoutAdmin } from '../../services/authService';
import { readStoredSession } from '../../services/tokenStorage';
import { SectionBoundary } from '../ui/SectionBoundary';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { sessionExpired } from '../../features/auth/authSlice';

const navigation = [
  { label: 'Dashboard', to: '/' },
  { label: 'Earnings', to: '/earnings' },
  { label: 'Dramas', to: '/dramas' },
  { label: 'Rewards', to: '/rewards' },
  { label: 'Support', to: '/support' },
  { label: 'Categories', to: '/categories' },
];

/** Provides the authenticated admin navigation, identity, and page frame. */
export function AdminLayout() {
  const [signingOut, setSigningOut] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const admin = useAppSelector((state) => state.auth.session?.admin);

  /** Signs the current admin out and returns to the login screen. */
  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    const session = readStoredSession();
    let unconfirmed = false;
    try {
      if (session) await logoutAdmin();
    } catch {
      unconfirmed = !!readStoredSession();
    }
    if (session !== readStoredSession()) return;
    dispatch(sessionExpired());
    navigate('/login', { replace: true, state: { unconfirmed } });
  }

  if (signingOut) return <p className="p-8 text-ink" role="status">Signing out...</p>;

  return (
    <div className="min-h-screen bg-white text-ink lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="flex flex-col border-b border-ink/10 bg-white p-5 lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="grid size-10 place-items-center rounded-xl bg-primary text-lg font-black text-white">M</div>
          <div>
            <p className="font-bold tracking-tight text-ink">Mint Stories</p>
            <p className="text-xs text-ink/60">Content studio</p>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:shrink-0 lg:flex-col">
          {navigation.filter(item => !['/rewards', '/support', '/earnings'].includes(item.to) || admin?.role === 'super_admin').map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `rounded-xl px-4 py-3 text-sm font-semibold transition ${
                isActive || (item.to !== '/' && location.pathname.startsWith(item.to))
                  ? 'bg-primary text-white'
                  : 'text-ink hover:bg-primary/10'
              }`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-2xl bg-primary/10 p-4 lg:block">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Signed in as</p>
          <p className="mt-2 truncate text-sm font-semibold text-ink">{admin?.email}</p>
          <p className="mt-1 text-xs capitalize text-ink/70">{admin?.role.replace('_', ' ')}</p>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-20 items-center justify-between border-b border-ink/10 px-5 sm:px-8">
          <p className="text-sm font-medium text-ink/70">Stories, thoughtfully managed.</p>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-52 truncate text-sm font-semibold sm:block">{admin?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary"
            >
              Sign out
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
          <SectionBoundary key={location.pathname}><Outlet /></SectionBoundary>
        </main>
      </div>
    </div>
  );
}

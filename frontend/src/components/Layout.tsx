import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import type { Role } from '../types';
import { Avatar } from './ui/Avatar';
import { Brand } from './ui/Brand';
import {
  CalendarIcon,
  DoctorIcon,
  HospitalIcon,
  LogoutIcon,
  MenuIcon,
  PatientIcon,
  CloseIcon,
  DashboardIcon,
  MessageIcon,
  PathIcon,
} from './ui/Icons';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Platform admin',
  HOSPITAL_ADMIN: 'Hospital admin',
  DOCTOR: 'Physician',
  PATIENT: 'Patient',
};

const PAGE_TITLES: Record<string, string> = {
  '/admin/tenants': 'Hospitals',
  '/hospital': 'Home',
  '/hospital/doctors': 'Doctors',
  '/hospital/patients': 'Patients',
  '/hospital/appointments': 'Appointments',
  '/hospital/journeys': 'Care journeys',
  '/hospital/between-visits': 'Between visits',
  '/doctor': 'My schedule',
  '/doctor/journeys': 'Care journeys',
  '/doctor/between-visits': 'Between visits',
  '/patient': 'My appointments',
};

function navForRole(role: Role): NavItem[] {
  switch (role) {
    case 'SUPER_ADMIN':
      return [
        { to: '/admin/tenants', label: 'Hospitals', icon: <HospitalIcon /> },
      ];
    case 'HOSPITAL_ADMIN':
      return [
        { to: '/hospital', label: 'Home', icon: <DashboardIcon />, end: true },
        { to: '/hospital/doctors', label: 'Doctors', icon: <DoctorIcon /> },
        { to: '/hospital/patients', label: 'Patients', icon: <PatientIcon /> },
        { to: '/hospital/appointments', label: 'Appointments', icon: <CalendarIcon /> },
        { to: '/hospital/journeys', label: 'Journeys', icon: <PathIcon /> },
        { to: '/hospital/between-visits', label: 'Between visits', icon: <MessageIcon /> },
      ];
    case 'DOCTOR':
      return [
        { to: '/doctor', label: 'Schedule', icon: <CalendarIcon />, end: true },
        { to: '/doctor/journeys', label: 'Journeys', icon: <PathIcon /> },
        { to: '/doctor/between-visits', label: 'Between visits', icon: <MessageIcon /> },
      ];
    case 'PATIENT':
      return [{ to: '/patient', label: 'Appointments', icon: <CalendarIcon />, end: true }];
    default:
      return [];
  }
}

function resolveTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith('/admin/tenants/')) return 'Hospital detail';
  return 'CareThread';
}

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!user) return null;

  const items = navForRole(user.role);
  const scopeName =
    user.role === 'SUPER_ADMIN'
      ? 'All hospitals'
      : user.tenantName ?? 'Your hospital';
  const pageTitle = resolveTitle(location.pathname);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-1 py-3 text-sm font-semibold transition ${
      isActive
        ? 'border-accent-500 text-ink-950'
        : 'border-transparent text-ink-500 hover:border-ink-200 hover:text-ink-800'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-primary-100 text-primary-900'
        : 'text-ink-700 hover:bg-ink-100'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button
            className="cursor-pointer rounded-lg p-2 text-ink-500 hover:bg-ink-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <MenuIcon />
          </button>

          <Brand compact to={items[0]?.to} />

          <div className="hidden min-w-0 flex-1 lg:block">
            <nav className="ml-6 flex items-center gap-5 overflow-x-auto">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={navLinkClass}
                >
                  <span className="opacity-80">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="truncate text-sm font-semibold text-ink-800">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-ink-400">
                {ROLE_LABEL[user.role]} · {scopeName}
              </p>
            </div>
            <Avatar name={user.fullName} size="sm" />
            <button
              onClick={() => void logout()}
              className="hidden cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 transition hover:bg-red-50 hover:text-red-700 sm:inline-flex"
            >
              <LogoutIcon />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/40"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-[17rem] flex-col bg-white shadow-soft">
            <div className="flex h-16 items-center justify-between border-b border-ink-100 px-4">
              <Brand compact />
              <button
                className="cursor-pointer rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="mx-3 mt-3 rounded-lg bg-primary-50 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-primary-700">
                {user.role === 'SUPER_ADMIN' ? 'Workspace' : 'Hospital'}
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-ink-900">
                {scopeName}
              </p>
            </div>
            <nav className="mt-3 flex-1 space-y-1 px-3">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={mobileLinkClass}
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-ink-100 p-3">
              <button
                onClick={() => void logout()}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-600 transition hover:bg-red-50 hover:text-red-700"
              >
                <LogoutIcon />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="border-b border-ink-200/50 bg-white/40">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-700">
            {scopeName}
          </p>
          <p className="font-display text-lg font-bold text-ink-950">{pageTitle}</p>
        </div>
      </div>

      <main className="flex-1">
        <div className="page-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

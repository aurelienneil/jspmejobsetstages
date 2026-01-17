'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FaClipboardList, FaTools, FaLightbulb, FaHome } from 'react-icons/fa';
import { ReactNode } from 'react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const links = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: <FaHome /> },
    { href: '/admin/dashboard/questionnaires', label: 'Questionnaires', icon: <FaClipboardList /> },
    { href: '/admin/dashboard/outils', label: 'Outils', icon: <FaTools /> },
    { href: '/admin/dashboard/suggestions', label: 'Suggestions', icon: <FaLightbulb /> },
  ];

  return (
    <div className="flex min-h-screen bg-gray-100">

      {/* --- SIDEBAR --- */}
      <aside className="w-64 bg-white shadow-lg p-6 flex flex-col">
        <h2 className="text-2xl font-bold text-gray-900 mb-10">Admin Panel</h2>

        <nav className="flex flex-col gap-2">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium
                  ${active ? 'bg-blue-600 text-white shadow-md' : 'text-gray-700 hover:bg-gray-200'}
                `}
              >
                {link.icon} <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto text-xs text-gray-400 text-center">
          © {new Date().getFullYear()} - Administration
        </div>
      </aside>

      {/* --- CONTENU PRINCIPAL --- */}
      <main className="flex-1 p-0 overflow-scroll h-screenc">
        {children}
      </main>
    </div>
  );
}

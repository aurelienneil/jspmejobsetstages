import SidebarProfile from '@/presentation/components/SideBarprofile';
import { ReactNode } from 'react';
SidebarProfile
export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-gray-50 min-h-screen flex flex-col">
      <div className="flex flex-col sm:flex-row lg:flex-row gap-6 py-4 px-1 lg:px-10 w-full">
        <main className="flex-1 max-w-3xl mx-auto lg:mx-0">{children}</main>
        <div className="w-full lg:w-1/5 max-w-xs lg:ml-auto">
          <SidebarProfile />
        </div>
      </div>
    </div>
  );
}
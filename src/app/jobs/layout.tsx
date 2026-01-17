'use client';

import SidebarProfile from '@/presentation/components/SideBarprofile';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {

  return (
    <div className=" mt-17  lg:flex lg:row bg-red lg:column" >
            <div className='min-w-[70%]'>
            {children}
            </div>
            <div >
            <SidebarProfile/>
            </div>
    </div>
  );
}
import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navigation/Navbar';
import { OfflineBanner } from '../components/common/OfflineBanner';
import { Footer } from '../components/navigation/Footer';

export function PublicLayout({ padded = false }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-sb-bg text-sb-text">
      <Navbar />
      <OfflineBanner />
      <main className={padded ? 'w-full flex-1 px-2 py-4 sm:px-3' : 'w-full flex-1'}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

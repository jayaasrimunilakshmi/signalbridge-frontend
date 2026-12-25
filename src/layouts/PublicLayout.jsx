import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { Navbar } from '../components/navigation/Navbar';
import { OfflineBanner } from '../components/common/OfflineBanner';
import { Footer } from '../components/navigation/Footer';
import { PageTransition } from '../components/common/PageTransition';

export function PublicLayout({ padded = false }) {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const isLanding = location.pathname === '/';
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / docHeight)));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const timer = setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [location.hash, location.pathname, prefersReducedMotion]);

  return (
    <div
      className={`flex min-h-screen w-full flex-col ${
        isLanding ? 'bg-sb-obsidian text-white' : 'bg-sb-bg text-sb-text'
      }`}
    >
      <Navbar transparentHero={isLanding} />

      {/* Subtle architectural viewport scroll progress indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-sb-blue via-sb-sky to-sb-cyan transition-[width] duration-75"
          style={{ width: `${(scrollProgress * 100).toFixed(1)}%` }}
        />
      </div>

      <OfflineBanner className={isLanding ? 'mt-[61px]' : ''} />
      <main className={padded ? 'w-full flex-1 px-2 py-4 sm:px-3' : 'w-full flex-1'}>
        <PageTransition routeKey={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

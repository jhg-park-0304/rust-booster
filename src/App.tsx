import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { SettingsDialog } from './components/SettingsDialog.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LessonPage } from './pages/LessonPage.tsx';
import { useApp } from './state.tsx';

export function App() {
  const { t, settingsOpen } = useApp();
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();

  // On small screens the sidebar is a drawer; close it after navigating.
  useEffect(() => setNavOpen(false), [location.pathname]);

  return (
    <div className="shell" data-nav={navOpen ? 'open' : 'closed'}>
      <button type="button" className="nav-toggle icon-button" onClick={() => setNavOpen(true)} aria-label={t('menu')}>
        <Menu size={18} aria-hidden />
      </button>
      <Sidebar onClose={() => setNavOpen(false)} />
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <div className="shell-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/lesson/:lessonId" element={<LessonPage />} />
          <Route path="/lesson/:lessonId/:stepId" element={<LessonPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
      {settingsOpen && <SettingsDialog />}
    </div>
  );
}

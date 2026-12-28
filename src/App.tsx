import { useCallback, useEffect, useState } from 'react';
import { Preloader } from './components/layout/Preloader';
import { Navbar } from './components/layout/Navbar';
import { SmoothScroll } from './components/layout/SmoothScroll';
import { ScrollProgress } from './components/layout/ScrollProgress';
import { BackToTop } from './components/layout/BackToTop';
import { Footer } from './components/layout/Footer';
import { Hero } from './sections/Hero';
import { About } from './sections/About';
import { TechStack } from './sections/TechStack';
import { SoftwareDev } from './sections/SoftwareDev';
import { GameDev } from './sections/GameDev';
import { CyberSecurity } from './sections/CyberSecurity';
import { FeaturedProjects } from './sections/FeaturedProjects';
import { LearningJourney } from './sections/LearningJourney';
import { Certifications } from './sections/Certifications';
import { GitHubSection } from './sections/GitHubSection';
import { Contact } from './sections/Contact';
import { lockScroll, scrollToSection } from './lib/scroll';

export default function App() {
  const [showPreloader, setShowPreloader] = useState(true);
  const [phase, setPhase] = useState<'loading' | 'ready'>('loading');
  const [fontsReady, setFontsReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    document.fonts.ready
      .then(() => mounted && setFontsReady(true))
      .catch(() => mounted && setFontsReady(true));
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', phase === 'loading');
    // Freeze Lenis + native scroll while the preloader is on screen.
    lockScroll(phase === 'loading');
  }, [phase]);

  // Deep links: once the preloader has left, jump to the requested section.
  useEffect(() => {
    if (showPreloader) return;
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (el && hash !== 'home') scrollToSection(hash, -72);
    }, 260);
    return () => window.clearTimeout(id);
  }, [showPreloader]);

  const onSceneReady = useCallback(() => setSceneReady(true), []);
  const onReveal = useCallback(() => setPhase('ready'), []);
  const onExited = useCallback(() => setShowPreloader(false), []);

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById('main');
          if (!main) return;
          main.focus({ preventScroll: true });
          scrollToSection('home');
        }}
      >
        Skip to main content
      </a>

      {showPreloader && (
        <Preloader
          sceneReady={sceneReady}
          fontsReady={fontsReady}
          onReveal={onReveal}
          onExited={onExited}
        />
      )}

      <SmoothScroll />
      <ScrollProgress />
      <Navbar ready={phase === 'ready'} />

      <main id="main" tabIndex={-1}>
        <Hero started={phase === 'ready'} onSceneReady={onSceneReady} />
        <About />
        <TechStack />
        <SoftwareDev />
        <GameDev />
        <CyberSecurity />
        <FeaturedProjects />
        <LearningJourney />
        <Certifications />
        <GitHubSection />
        <Contact />
      </main>

      <Footer />
      <BackToTop />
      <div className="noise-layer" aria-hidden="true" />
    </>
  );
}

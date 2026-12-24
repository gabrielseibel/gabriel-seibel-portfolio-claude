import { lazy, Suspense, useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import CustomCursor from './components/CustomCursor';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Navbar from './components/Navbar';
import ScrollProgress from './components/ScrollProgress';
import SectionsErrorBoundary from './components/SectionsErrorBoundary';
import { flushPendingScroll } from './lib/scrollToSection';

// Começa a baixar já na abertura, em paralelo ao Hero, e não ao rolar: assim o
// Hero aparece antes e o React monta o resto em fatias, sem travar a tela.
const sectionsImport = import('./components/Sections');
const Sections = lazy(() => sectionsImport);

export default function App() {
  const [sectionsReady, setSectionsReady] = useState(false);
  const handleReady = useCallback(() => {
    setSectionsReady(true);
    flushPendingScroll();
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
      <CustomCursor />
      <ScrollProgress />
      <Navbar sectionsReady={sectionsReady} />
      <main>
        <Hero />
        <SectionsErrorBoundary>
          <Suspense fallback={<div className="min-h-screen" />}>
            <Sections onReady={handleReady} />
          </Suspense>
        </SectionsErrorBoundary>
      </main>
      <Footer />
    </motion.div>
  );
}

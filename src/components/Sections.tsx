import { useEffect } from 'react';
import About from './About';
import Contact from './Contact';
import Experience from './Experience';
import Manifesto from './Manifesto';
import Projects from './Projects';
import Skills from './Skills';

interface SectionsProps {
  onReady: () => void;
}

/** Tudo que vem depois do Hero, em um arquivo JS à parte (ver App.tsx). */
export default function Sections({ onReady }: SectionsProps) {
  useEffect(onReady, [onReady]);

  return (
    <>
      <About />
      <Experience />
      <Skills />
      <Projects />
      <Manifesto />
      <Contact />
    </>
  );
}

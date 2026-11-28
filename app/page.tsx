import Cta from '@/components/Cta';
import CutShowcase from '@/components/CutShowcase';
import Faq from '@/components/Faq';
import Features from '@/components/Features';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import Navbar from '@/components/Navbar';
import Steps from '@/components/Steps';
import PlateTraveller from '@/components/PlateTraveller';
import TileReveal from '@/components/TileReveal';

export default function Home() {
  return (
    <>
      <TileReveal />
      <PlateTraveller />
      <Navbar />
      <main>
        <Hero />
        <CutShowcase />
        <Features />
        <Steps />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}

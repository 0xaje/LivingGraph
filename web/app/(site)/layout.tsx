import {Header} from '@/components/site/Header';
import {Footer} from '@/components/site/Footer';

export default function SiteLayout({children}: {children: React.ReactNode}) {
  return (
    <>
      <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-[90] rounded-full bg-accent text-accent-ink px-5 h-11 inline-flex items-center font-bold">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
    </>
  );
}

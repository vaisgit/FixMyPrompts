import { useEffect } from 'react';
import SiteLayout, { usePageMetadata } from '@/components/SiteLayout';

const Contact = () => {
  usePageMetadata({
    title: 'Contact FixMyPrompts',
    description: 'Contact the FixMyPrompts team with questions or feedback.',
    path: '/contact',
  });

  useEffect(() => {
    // Load Calendly script
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      // Cleanup: remove script when component unmounts
      const existingScript = document.querySelector('script[src="https://assets.calendly.com/assets/external/widget.js"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        <div className="text-center">
          <h1 className="font-serif text-4xl font-medium tracking-tight text-slate-900 sm:text-5xl">Contact</h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-700">Questions or feedback? Choose a time to talk with us.</p>
          <div className="w-full flex justify-center">
            <div className="w-full max-w-2xl">
              <style>{`
                .calendly-inline-widget {
                  height: 680px;
                }
                @media screen and (max-width: 640px) {
                  .calendly-inline-widget { height: 620px !important; }
                }
              `}</style>
              <div 
                className="calendly-inline-widget rounded-xl shadow-lg overflow-hidden" 
                data-url="https://calendly.com/vaisakhans/reachout?hide_gdpr_banner=1" 
                style={{ minWidth: 0, width: '100%', height: '680px' }}
              ></div>
            </div>
          </div>
        </div>
      </main>
    </SiteLayout>
  );
};

export default Contact;

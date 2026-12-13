import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

const Contact = () => {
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
    <div className="min-h-screen bg-background">
      <header className="w-full py-4 sm:py-6 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link 
            to="/" 
            className="flex items-center text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <img 
            src="/fixmyprompts-logo.png" 
            alt="FixMyPrompts" 
            className="h-8 sm:h-10 object-contain"
          />
        </div>
      </header>
      
      <main className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-4">Contact</h1>
          <div className="w-full flex justify-center">
            <div className="w-full max-w-2xl">
              <style>{`
                .calendly-inline-widget {
                  height: 700px;
                }
                @media screen and (max-width: 640px) {
                  .calendly-inline-widget { 
                    height: 600px !important; 
                  }
                }
              `}</style>
              <div 
                className="calendly-inline-widget rounded-xl shadow-lg overflow-hidden" 
                data-url="https://calendly.com/vaisakhans/reachout?hide_gdpr_banner=1" 
                style={{ minWidth: '320px', height: '700px' }}
              ></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Contact;

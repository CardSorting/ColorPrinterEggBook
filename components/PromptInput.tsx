import React, { useState, useEffect } from 'react';
import { ArtStyle, GeneratedImage } from '../types';
import { 
  Wand2, 
  Loader2, 
  ChevronRight, 
  ChevronLeft, 
  Smile, 
  Feather, 
  Snowflake, 
  Zap, 
  CheckCircle,
  RotateCcw,
  Download,
  Printer,
  AlertCircle
} from 'lucide-react';

interface PromptInputProps {
  onGenerate: (theme: string, style: ArtStyle) => void;
  isGenerating: boolean;
  latestImage?: GeneratedImage;
  error?: string | null;
}

const STYLE_OPTIONS = [
  { 
    id: ArtStyle.SIMPLE, 
    label: 'Simple', 
    description: 'Thick lines, easy to color. Perfect for kids.',
    icon: Smile 
  },
  { 
    id: ArtStyle.DETAILED, 
    label: 'Realistic', 
    description: 'Intricate details and textures for adults.',
    icon: Feather 
  },
  { 
    id: ArtStyle.MANDALA, 
    label: 'Mandala', 
    description: 'Geometric patterns for relaxation.',
    icon: Snowflake 
  },
  { 
    id: ArtStyle.ANIME, 
    label: 'Anime', 
    description: 'Dynamic manga-style line art.',
    icon: Zap 
  },
];

const PromptInput: React.FC<PromptInputProps> = ({ onGenerate, isGenerating, latestImage, error }) => {
  const [step, setStep] = useState(1);
  const [theme, setTheme] = useState('');
  const [style, setStyle] = useState<ArtStyle>(ArtStyle.SIMPLE);
  const [lastProcessedImageId, setLastProcessedImageId] = useState<string | undefined>(latestImage?.id);

  // Smart transition logic for Success Step
  useEffect(() => {
    // 1. Handle deletion or empty state
    if (!latestImage) {
      if (step === 4) setStep(1); // Reset to start if the viewed image is deleted
      return;
    }

    // 2. State Consistency: If we are on the result step, but the latest image 
    // effectively switched to a 'pending' one (e.g. via batch import or deletion of top item),
    // we must exit the result step to avoid showing a broken image.
    if (step === 4 && latestImage.status !== 'success') {
      setStep(1);
      return;
    }

    // 3. Auto-advance: Only jump to Success step if:
    //    - We are not currently in the middle of a manual generation (loading handled by button)
    //    - It's a new image ID we haven't shown yet
    //    - AND the image is actually ready (status is success)
    if (
      !isGenerating && 
      latestImage.id !== lastProcessedImageId && 
      latestImage.status === 'success'
    ) {
      setLastProcessedImageId(latestImage.id);
      setStep(4);
    }
  }, [isGenerating, latestImage, lastProcessedImageId, step]);

  // Handle errors by showing them in the UI
  useEffect(() => {
    if (error && step === 3) {
      // Logic to handle error display is embedded in renderStep3
    }
  }, [error, step]);

  const handleNext = () => {
    if (step === 1 && !theme.trim()) return;
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleGenerateClick = () => {
    onGenerate(theme, style);
    // We stay on step 3 (loading state handled by isGenerating prop)
  };

  const handleReset = () => {
    setTheme('');
    setStyle(ArtStyle.SIMPLE);
    setStep(1);
  };

  const handleDownload = () => {
    if (!latestImage || !latestImage.url) return;
    const link = document.createElement('a');
    link.href = latestImage.url;
    link.download = `colorcraft-${latestImage.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    if (!latestImage || !latestImage.url) return;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Coloring Page</title>
            <style>
              body { margin: 0; display: flex; justify-content: center; align-items: center; height: 100vh; }
              img { max-width: 100%; max-height: 100%; object-fit: contain; }
              @media print {
                body { -webkit-print-color-adjust: exact; }
                img { width: 100%; height: auto; }
              }
            </style>
          </head>
          <body>
            <img src="${latestImage.url}" onload="window.print();window.close()" />
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // --- Step Content Renderers ---

  const renderStep1 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="text-center space-y-2">
        <h3 className="text-xl font-bold text-slate-800">What do you want to color?</h3>
        <p className="text-slate-500 text-sm">Describe the scene, characters, or objects.</p>
      </div>
      <textarea
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
        placeholder="e.g., A happy astronaut exploring a candy planet with a robot dog..."
        className="w-full h-32 p-4 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none resize-none text-lg text-slate-800 placeholder:text-slate-400"
        autoFocus
      />
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="text-center space-y-2">
        <h3 className="text-xl font-bold text-slate-800">Choose an Art Style</h3>
        <p className="text-slate-500 text-sm">How should the drawing look?</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {STYLE_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isSelected = style === option.id;
          return (
            <button
              key={option.id}
              onClick={() => setStyle(option.id)}
              className={`relative p-4 rounded-xl border-2 text-left transition-all duration-200 group
                ${isSelected 
                  ? 'border-indigo-600 bg-indigo-50 shadow-md ring-2 ring-indigo-600/20' 
                  : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 group-hover:text-indigo-600'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className={`font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-900'}`}>
                    {option.label}
                  </div>
                  <div className={`text-xs mt-1 ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>
                    {option.description}
                  </div>
                </div>
              </div>
              {isSelected && (
                <div className="absolute top-4 right-4 text-indigo-600">
                  <CheckCircle className="w-5 h-5 fill-indigo-600 text-white" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300 text-center py-4">
      <div className="space-y-2">
        <h3 className="text-2xl font-bold text-slate-800">Ready to Create?</h3>
        <p className="text-slate-500">We'll generate a unique coloring page for you.</p>
      </div>

      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 text-left max-w-sm mx-auto space-y-4">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Subject</span>
          <p className="font-medium text-slate-800 mt-1">{theme}</p>
        </div>
        <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
          <div className="p-2 bg-white border border-slate-200 rounded-lg">
             {(() => {
                const opt = STYLE_OPTIONS.find(o => o.id === style);
                const Icon = opt?.icon || Smile;
                return <Icon className="w-5 h-5 text-indigo-600" />;
             })()}
          </div>
          <div>
             <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Style</span>
             <p className="font-medium text-slate-800">
               {STYLE_OPTIONS.find(o => o.id === style)?.label}
             </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}
    </div>
  );

  const renderSuccess = () => (
    <div className="space-y-6 animate-in zoom-in-95 duration-500 text-center">
      <div className="flex flex-col items-center justify-center gap-2">
        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2">
          <Wand2 className="w-6 h-6" />
        </div>
        <h3 className="text-2xl font-bold text-slate-800">It's Ready!</h3>
        <p className="text-slate-500">Here is your custom coloring page.</p>
      </div>

      {latestImage && latestImage.url && (
        <div className="relative group rounded-xl overflow-hidden border-2 border-slate-100 shadow-xl max-w-sm mx-auto bg-white">
          <div className="aspect-[3/4] w-full relative">
            <img 
              src={latestImage.url} 
              alt="Generated Result" 
              className="w-full h-full object-contain p-4"
            />
          </div>
          
          {/* Action Bar */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
             <button 
               onClick={handlePrint}
               className="bg-white text-slate-700 hover:text-indigo-600 p-3 rounded-full shadow-lg border border-slate-100 hover:scale-110 transition-all"
               title="Print"
             >
               <Printer className="w-5 h-5" />
             </button>
             <button 
               onClick={handleDownload}
               className="bg-indigo-600 text-white p-3 rounded-full shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 hover:scale-110 transition-all"
               title="Download"
             >
               <Download className="w-5 h-5" />
             </button>
          </div>
        </div>
      )}

      <div className="pt-4">
        <button
          onClick={handleReset}
          className="text-indigo-600 font-medium hover:text-indigo-800 flex items-center justify-center gap-2 mx-auto px-6 py-2 rounded-lg hover:bg-indigo-50 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Create Another Page
        </button>
      </div>
    </div>
  );

  // --- Main Render ---

  return (
    <div className="w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
      
      {/* Step Progress Indicator (Only for creation steps) */}
      {step < 4 && (
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100">
          <div className="flex items-center justify-between max-w-xs mx-auto relative">
             {/* Connecting Line */}
             <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -z-0"></div>
             
             {[1, 2, 3].map((s) => (
               <div 
                 key={s} 
                 className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300
                   ${step >= s 
                     ? 'bg-indigo-600 text-white ring-4 ring-white' 
                     : 'bg-white border-2 border-slate-200 text-slate-400'
                   }
                   ${step === s ? 'scale-110 shadow-lg shadow-indigo-500/30' : ''}
                 `}
               >
                 {s}
               </div>
             ))}
          </div>
          <div className="flex justify-between max-w-xs mx-auto mt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span className={step >= 1 ? 'text-indigo-600' : ''}>Theme</span>
            <span className={step >= 2 ? 'text-indigo-600' : ''}>Style</span>
            <span className={step >= 3 ? 'text-indigo-600' : ''}>Create</span>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="p-6 md:p-10 min-h-[400px] flex flex-col">
        <div className="flex-grow flex flex-col justify-center">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderSuccess()}
        </div>

        {/* Footer Navigation (Only for creation steps) */}
        {step < 4 && (
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-50">
            {step > 1 ? (
              <button 
                onClick={handleBack}
                className="flex items-center gap-2 text-slate-500 font-medium hover:text-slate-800 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors"
                disabled={isGenerating}
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <div></div> // Spacer
            )}

            {step < 3 ? (
              <button 
                onClick={handleNext}
                disabled={!theme.trim()}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all
                  ${!theme.trim() 
                    ? 'bg-slate-200 cursor-not-allowed text-slate-400' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 hover:-translate-y-0.5'
                  }`}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button 
                onClick={handleGenerateClick}
                disabled={isGenerating}
                className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-white transition-all
                  ${isGenerating 
                    ? 'bg-slate-300 cursor-wait' 
                    : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 hover:-translate-y-0.5'
                  }`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-5 h-5" />
                    Generate Page
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PromptInput;
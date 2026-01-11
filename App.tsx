import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import PromptInput from './components/PromptInput';
import ImageCard from './components/ImageCard';
import JsonExportModal from './components/JsonExportModal';
import JsonImportModal from './components/JsonImportModal';
import { generateColoringPage } from './services/geminiService';
import { GeneratedImage, ArtStyle } from './types';
import { FileText, Play, Pause, XCircle, Loader2, CheckCircle2 } from 'lucide-react';

const BATCH_DELAY_MS = 1000; // Reduced delay for snappier processing

const App: React.FC = () => {
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false); // For manual UI generation
  const [error, setError] = useState<string | null>(null); // For manual UI generation
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  
  // Queue Control
  const [isQueuePaused, setIsQueuePaused] = useState(false);
  const isBatchProcessing = useRef(false);

  // Queue Stats
  const pendingCount = images.filter(img => img.status === 'pending').length;
  const generatingCount = images.filter(img => img.status === 'generating').length;
  const activeCount = pendingCount + generatingCount;
  const isProcessingBatch = activeCount > 0;
  
  const [batchTotal, setBatchTotal] = useState(0);
  const prevActiveCount = useRef(0);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('colorcraft_images');
    if (saved) {
      try {
        setImages(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved images", e);
      }
    }
  }, []);

  // Save to local storage whenever images change
  useEffect(() => {
    localStorage.setItem('colorcraft_images', JSON.stringify(images));
  }, [images]);

  // Track Batch Progress
  useEffect(() => {
    const diff = activeCount - prevActiveCount.current;
    
    if (activeCount === 0) {
      setBatchTotal(0);
    } else {
       if (diff > 0) {
         // If we added items, increase the total to maintain relative progress or start new batch
         setBatchTotal(prev => (prev === 0 ? activeCount : prev + diff));
       }
    }
    prevActiveCount.current = activeCount;
  }, [activeCount]);

  const batchProgress = batchTotal > 0 ? Math.round(((batchTotal - activeCount) / batchTotal) * 100) : 0;

  // Robust Batch Processing Queue
  useEffect(() => {
    let isMounted = true;

    const processQueue = async () => {
      // 1. Safety Checks
      if (isBatchProcessing.current || isQueuePaused) return;

      const pendingIndex = images.findIndex(img => img.status === 'pending');
      if (pendingIndex === -1) return; // Nothing to do

      // 2. Lock
      isBatchProcessing.current = true;
      const itemToProcess = images[pendingIndex];

      // 3. Mark as Generating
      setImages(prev => prev.map((img, idx) => 
        idx === pendingIndex ? { ...img, status: 'generating' } : img
      ));

      try {
        // 4. Buffer Delay
        // We assume the user might want to see the "Generating" state for a moment,
        // and we need to space out API calls.
        if (isMounted) await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
        if (!isMounted) {
           isBatchProcessing.current = false;
           return;
        }

        // 5. Generate
        let styleToUse = ArtStyle.SIMPLE;
        const normalizedStyle = itemToProcess.style.toLowerCase();
        
        if (normalizedStyle.includes('detailed') || normalizedStyle.includes('realistic')) styleToUse = ArtStyle.DETAILED;
        else if (normalizedStyle.includes('mandala')) styleToUse = ArtStyle.MANDALA;
        else if (normalizedStyle.includes('anime')) styleToUse = ArtStyle.ANIME;
        
        const url = await generateColoringPage(itemToProcess.prompt, styleToUse);

        // 6. Success Update
        if (isMounted) {
          setImages(prev => prev.map(img => 
            img.id === itemToProcess.id ? { ...img, url, status: 'success' } : img
          ));
        }
      } catch (err: any) {
        console.error("Batch processing error", err);
        if (isMounted) {
          setImages(prev => prev.map(img => 
            img.id === itemToProcess.id ? { ...img, status: 'error', errorMessage: err.message } : img
          ));
        }
      } finally {
        // 7. Release Lock
        // We release the lock immediately. The state update (Success/Error) will trigger this effect again.
        // Small delay to ensure state updates propagate before unlocking fully? 
        // No, React state updates are batched, but we want to ensure the effect re-runs.
        isBatchProcessing.current = false;
      }
    };

    processQueue();

    return () => {
      isMounted = false;
    };
  }, [images, isQueuePaused]); // Re-run when images change or pause state toggles

  const handleGenerate = async (theme: string, style: ArtStyle) => {
    setIsGenerating(true);
    setError(null);

    try {
      const url = await generateColoringPage(theme, style);
      
      const newImage: GeneratedImage = {
        id: crypto.randomUUID(),
        url,
        prompt: theme,
        style,
        createdAt: Date.now(),
        status: 'success'
      };

      setImages((prev) => [newImage, ...prev]);
    } catch (err: any) {
      setError(err.message || "Something went wrong while generating the image.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = (id: string) => {
    const img = images.find(i => i.id === id);
    // Allow deleting pending/error items without confirmation
    if (img && (img.status === 'pending' || img.status === 'error')) {
      setImages((prev) => prev.filter((i) => i.id !== id));
      return;
    }

    if (window.confirm("Are you sure you want to delete this page?")) {
      setImages((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handleClearQueue = () => {
    if (window.confirm("Remove all pending items from the queue?")) {
      setImages(prev => prev.filter(img => img.status !== 'pending'));
    }
  };

  const handleImport = (importedImages: GeneratedImage[]) => {
    setImages((prev) => {
      const existingIds = new Set(prev.map(img => img.id));
      const uniqueImported = importedImages.filter(img => !existingIds.has(img.id));
      return [...uniqueImported, ...prev];
    });
    // Auto-resume if paused when new items added? Optional. Keeping current state is safer.
    setIsQueuePaused(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 pb-20">
      <Header onImportClick={() => setIsImportModalOpen(true)} />

      {/* Queue Control Bar (Sticky) */}
      {isProcessingBatch && (
        <div className="bg-indigo-900 text-white sticky top-16 z-40 shadow-lg animate-in slide-in-from-top-2 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between relative z-10">
             <div className="flex items-center gap-4">
               {isQueuePaused ? (
                 <div className="p-2 bg-amber-500/20 rounded-lg">
                   <Pause className="w-5 h-5 text-amber-300" />
                 </div>
               ) : (
                 <div className="p-2 bg-indigo-500/20 rounded-lg">
                   <Loader2 className="w-5 h-5 animate-spin text-indigo-300" />
                 </div>
               )}
               <div>
                 <div className="flex items-center gap-2">
                   <p className="text-sm font-bold text-white">
                     {isQueuePaused ? "Batch Paused" : "Generating Pages..."}
                   </p>
                   <span className="text-xs bg-indigo-800 px-2 py-0.5 rounded-full text-indigo-200">
                     {Math.max(0, batchTotal - activeCount)} / {batchTotal}
                   </span>
                 </div>
                 <p className="text-xs text-indigo-300 mt-0.5">
                   {pendingCount} pending · {generatingCount} generating
                 </p>
               </div>
             </div>

             <div className="flex items-center gap-3">
               <button 
                 onClick={() => setIsQueuePaused(!isQueuePaused)}
                 className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-xs font-medium transition-colors border border-indigo-700 hover:border-indigo-600"
               >
                 {isQueuePaused ? (
                   <> <Play className="w-3.5 h-3.5" /> Resume </>
                 ) : (
                   <> <Pause className="w-3.5 h-3.5" /> Pause </>
                 )}
               </button>
               <button 
                 onClick={handleClearQueue}
                 className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-800/50 hover:bg-red-900/80 text-xs font-medium transition-colors text-indigo-200 hover:text-white border border-indigo-700/50 hover:border-red-800"
               >
                 <XCircle className="w-3.5 h-3.5" /> 
                 <span className="hidden sm:inline">Clear Queue</span>
                 <span className="sm:hidden">Clear</span>
               </button>
             </div>
          </div>
          
          {/* Progress Bar Background */}
          <div className="absolute bottom-0 left-0 h-1 bg-indigo-950 w-full z-0">
             <div 
               className="h-full bg-gradient-to-r from-indigo-400 to-purple-400 transition-all duration-500 ease-out"
               style={{ width: `${batchProgress}%` }}
             />
          </div>
        </div>
      )}

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Hero / Wizard Section */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-slate-900">
              Turn Ideas into <span className="text-indigo-600">Coloring Pages</span>
            </h2>
            <p className="text-slate-600 text-lg">
              Create printable coloring sheets in seconds.
            </p>
          </div>
          
          <PromptInput 
            onGenerate={handleGenerate} 
            isGenerating={isGenerating} 
            latestImage={images[0]}
            error={error}
          />
        </div>

        {/* Gallery Section */}
        {images.length > 0 && (
          <div className="mt-12 border-t border-slate-200 pt-12">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                Your Gallery 
                <span className="bg-slate-100 text-slate-600 text-sm py-0.5 px-2 rounded-full">{images.length}</span>
              </h3>
              
              <button
                onClick={() => setIsJsonModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 text-sm font-medium hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"
              >
                <FileText className="w-4 h-4" />
                Export Book
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {images.map((img) => (
                <ImageCard key={img.id} image={img} onDelete={handleDelete} />
              ))}
            </div>
          </div>
        )}
        
        {images.length === 0 && !isGenerating && (
          <div className="text-center py-12 opacity-50">
            <p className="text-slate-400">Your generated pages will appear here.</p>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© {new Date().getFullYear()} ColorCraft AI. Powered by Google Gemini.</p>
        </div>
      </footer>

      {/* Export Modal (Renamed visually to "Export Book") */}
      <JsonExportModal 
        isOpen={isJsonModalOpen} 
        onClose={() => setIsJsonModalOpen(false)} 
        images={images} 
      />

      {/* JSON Import Modal */}
      <JsonImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImport}
      />
    </div>
  );
};

export default App;
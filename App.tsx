import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import PromptInput from './components/PromptInput';
import ImageCard from './components/ImageCard';
import JsonExportModal from './components/JsonExportModal';
import JsonImportModal from './components/JsonImportModal';
import { generateColoringPage } from './services/geminiService';
import { GeneratedImage, ArtStyle } from './types';
import { Info, FileJson } from 'lucide-react';

const App: React.FC = () => {
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false); // For manual UI generation
  const [error, setError] = useState<string | null>(null); // For manual UI generation
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  
  // Use a ref to track if a batch generation is currently in progress to prevent overlaps
  const isBatchProcessing = useRef(false);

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

  // Batch Processing Effect
  useEffect(() => {
    const processQueue = async () => {
      if (isBatchProcessing.current) return;

      const pendingIndex = images.findIndex(img => img.status === 'pending');
      
      if (pendingIndex === -1) return; // Nothing to process

      isBatchProcessing.current = true;
      const itemToProcess = images[pendingIndex];

      // Update status to generating
      setImages(prev => prev.map((img, idx) => 
        idx === pendingIndex ? { ...img, status: 'generating' } : img
      ));

      try {
        // Map string style from JSON to Enum if needed, or cast if it matches
        // The service expects ArtStyle enum values, but let's be robust
        let styleToUse = ArtStyle.SIMPLE;
        const normalizedStyle = itemToProcess.style.toLowerCase();
        
        if (normalizedStyle.includes('detailed') || normalizedStyle.includes('realistic')) styleToUse = ArtStyle.DETAILED;
        else if (normalizedStyle.includes('mandala')) styleToUse = ArtStyle.MANDALA;
        else if (normalizedStyle.includes('anime')) styleToUse = ArtStyle.ANIME;
        
        const url = await generateColoringPage(itemToProcess.prompt, styleToUse);

        setImages(prev => prev.map(img => 
          img.id === itemToProcess.id ? { ...img, url, status: 'success' } : img
        ));
      } catch (err: any) {
        console.error("Batch processing error", err);
        setImages(prev => prev.map(img => 
          img.id === itemToProcess.id ? { ...img, status: 'error', errorMessage: err.message } : img
        ));
      } finally {
        isBatchProcessing.current = false;
        // The effect will run again because `images` changed, triggering the next item
      }
    };

    processQueue();
  }, [images]);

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
    // If it's pending/error/generating, just delete without confirm
    const img = images.find(i => i.id === id);
    if (img && (img.status === 'pending' || img.status === 'error')) {
      setImages((prev) => prev.filter((i) => i.id !== id));
      return;
    }

    if (window.confirm("Are you sure you want to delete this page?")) {
      setImages((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handleImport = (importedImages: GeneratedImage[]) => {
    // Merge imported images at the top, avoiding duplicates by ID
    setImages((prev) => {
      const existingIds = new Set(prev.map(img => img.id));
      const uniqueImported = importedImages.filter(img => !existingIds.has(img.id));
      return [...uniqueImported, ...prev];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <Header onImportClick={() => setIsImportModalOpen(true)} />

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
                <FileJson className="w-4 h-4" />
                Export Book Data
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

      {/* JSON Export Modal */}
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
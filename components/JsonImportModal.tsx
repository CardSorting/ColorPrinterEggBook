import React, { useState } from 'react';
import { X, Upload, AlertCircle, FileJson, Check, Copy } from 'lucide-react';
import { GeneratedImage } from '../types';

interface JsonImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (images: GeneratedImage[]) => void;
}

const JsonImportModal: React.FC<JsonImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [templateCopied, setTemplateCopied] = useState(false);

  if (!isOpen) return null;

  const handleImport = () => {
    setError(null);
    if (!jsonInput.trim()) {
       setError("Please paste the JSON content.");
       return;
    }

    try {
      const parsed = JSON.parse(jsonInput);
      
      // Basic validation
      if (!parsed.pages || !Array.isArray(parsed.pages)) {
        throw new Error("Invalid JSON format. Missing 'pages' array.");
      }

      const importedImages: GeneratedImage[] = parsed.pages.map((p: any) => {
        const isPending = !p.imageData;
        
        return {
          id: p.id || crypto.randomUUID(),
          url: p.imageData || undefined,
          prompt: p.prompt || 'Imported Page',
          style: p.style || 'Simple',
          createdAt: p.createdTimestamp || Date.now(),
          status: isPending ? 'pending' : 'success'
        };
      });

      if (importedImages.length === 0) {
        throw new Error("No valid pages found in the JSON input.");
      }

      onImport(importedImages);
      setJsonInput(''); // Clear on success
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to parse JSON. Please check the format.");
    }
  };

  const handleCopyTemplate = async () => {
    // Generate a complete 30-page book flow
    const themes = [
      "Front Cover: Magical Forest Title Page with Vines",
      "Page 1: A cute baby deer sleeping under a fern",
      "Page 2: A wise old owl wearing reading glasses on a branch",
      "Page 3: A friendly squirrel holding a giant acorn",
      "Page 4: Detailed forest floor with mushrooms and snails",
      "Page 5: A wooden bridge crossing a babbling brook",
      "Page 6: Mandala pattern made of oak leaves and acorns",
      "Page 7: A hidden fairy door in a tree trunk",
      "Page 8: A family of rabbits having tea",
      "Page 9: A detailed butterfly resting on a wildflower",
      "Page 10: Mandala pattern of blooming flowers",
      "Page 11: A bear cub climbing a tree",
      "Page 12: A fox peeking out from a hollow log",
      "Page 13: Detailed pinecone and needle arrangement",
      "Page 14: A raccoon washing its hands in the stream",
      "Page 15: Mandala pattern of sun rays and clouds",
      "Page 16: A hedgehog rolling in autumn leaves",
      "Page 17: A majestic stag standing on a hill",
      "Page 18: Detailed tree bark texture with moss",
      "Page 19: A woodpecker on a birch tree",
      "Page 20: Mandala pattern of snowflakes (Winter is coming)",
      "Page 21: A wolf howling at the moon",
      "Page 22: A cozy log cabin in the woods",
      "Page 23: Detailed spiderweb with morning dew drops",
      "Page 24: A frog sitting on a lily pad",
      "Page 25: Mandala pattern of stars and moon phases",
      "Page 26: A mysterious path leading into the mist",
      "Page 27: A unicorn grazing in a clearing (Fantasy twist)",
      "Page 28: Detailed ancient stone ruins covered in ivy",
      "Page 29: A dragon sleeping on a pile of leaves",
      "Page 30: Back Cover: The End with a sleeping cat"
    ];

    const pages = themes.map((theme) => {
      let style = "Simple";
      const lower = theme.toLowerCase();
      if (lower.includes("detailed") || lower.includes("texture") || lower.includes("ruins")) style = "Detailed";
      else if (lower.includes("mandala") || lower.includes("pattern")) style = "Mandala";
      else if (lower.includes("dragon") || lower.includes("unicorn") || lower.includes("magic")) style = "Anime";
      
      return {
        prompt: theme,
        style: style
      };
    });

    const template = {
      metadata: {
        title: "30-Page Forest Adventure Book",
        description: "A complete generated coloring book flow.",
        created: new Date().toISOString()
      },
      pages: pages
    };
    
    try {
      await navigator.clipboard.writeText(JSON.stringify(template, null, 2));
      setTemplateCopied(true);
      setTimeout(() => setTemplateCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy template', err);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg">
              <Upload className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Import / Batch Request</h3>
              <p className="text-xs text-slate-500">Paste a JSON file to auto-generate a full book.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-200 p-2 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-grow overflow-hidden flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm">
            <p className="text-slate-600">Need a sample?</p>
            <button 
              onClick={handleCopyTemplate}
              className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium text-xs sm:text-sm px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
            >
              {templateCopied ? <Check className="w-3.5 h-3.5" /> : <FileJson className="w-3.5 h-3.5" />}
              {templateCopied ? "Template Copied!" : "Copy 30-Page Template"}
            </button>
          </div>

          <div className="relative flex-grow border-2 border-slate-200 border-dashed rounded-xl bg-slate-50/50 overflow-hidden focus-within:border-indigo-500 focus-within:bg-white transition-all">
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='Paste JSON here...'
              className="w-full h-full p-4 font-mono text-xs text-slate-600 resize-none outline-none bg-transparent placeholder:text-slate-400"
              spellCheck={false}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-white flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
             onClick={handleImport}
             className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20"
          >
             Process JSON
          </button>
        </div>
      </div>
    </div>
  );
};

export default JsonImportModal;
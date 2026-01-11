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
    const rawInput = jsonInput.trim();
    
    if (!rawInput) {
       setError("Please paste the JSON content.");
       return;
    }

    try {
      let parsed: any;
      
      // 1. JSON Syntax Check
      try {
        parsed = JSON.parse(rawInput);
      } catch (e) {
        throw new Error("Invalid JSON syntax. Please check for missing brackets, quotes, or commas.");
      }
      
      // 2. Structure Normalization (Support { pages: [] } OR [])
      let pagesList: any[] = [];
      
      if (Array.isArray(parsed)) {
          pagesList = parsed;
      } else if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.pages)) {
              pagesList = parsed.pages;
          } else {
              throw new Error("JSON object must contain a 'pages' array.");
          }
      } else {
          throw new Error("Invalid format. Root must be an array or an object with a 'pages' property.");
      }

      if (pagesList.length === 0) {
        throw new Error("The import list is empty.");
      }

      if (pagesList.length > 50) {
          throw new Error(`Too many items. Limit is 50 pages per import (You have ${pagesList.length}).`);
      }

      // 3. Item Validation & Sanitization
      const validImages: GeneratedImage[] = [];
      let skippedCount = 0;

      for (const item of pagesList) {
          if (!item || typeof item !== 'object') {
              skippedCount++;
              continue;
          }

          // Validate Prompt (Allow 'prompt', 'theme', or 'description' keys)
          let prompt = item.prompt;
          if (typeof prompt !== 'string' || !prompt.trim()) {
              if (item.theme && typeof item.theme === 'string') prompt = item.theme;
              else if (item.description && typeof item.description === 'string') prompt = item.description;
              else {
                  skippedCount++;
                  continue; 
              }
          }
          
          prompt = prompt.trim();

          // Validate Style Normalization
          let style = 'Simple';
          if (item.style && typeof item.style === 'string') {
              const s = item.style.trim().toLowerCase();
              if (s.includes('detailed') || s.includes('realistic') || s.includes('complex')) style = 'Detailed';
              else if (s.includes('mandala') || s.includes('pattern') || s.includes('geometric')) style = 'Mandala';
              else if (s.includes('anime') || s.includes('manga') || s.includes('cartoon')) style = 'Anime';
              else style = 'Simple';
          }

          // Validate ID or Generate
          const id = (item.id && typeof item.id === 'string') ? item.id : crypto.randomUUID();
          
          // Validate Image Data (if resuming export)
          const imageData = (item.imageData && typeof item.imageData === 'string' && item.imageData.startsWith('data:image')) 
              ? item.imageData 
              : undefined;

          // Validate Timestamp
          const created = (typeof item.createdTimestamp === 'number') ? item.createdTimestamp : Date.now();

          const isPending = !imageData;

          validImages.push({
              id,
              url: imageData,
              prompt,
              style,
              createdAt: created,
              status: isPending ? 'pending' : 'success'
          });
      }

      if (validImages.length === 0) {
        throw new Error("No valid pages found. Each item must have a 'prompt' text.");
      }

      onImport(validImages);
      setJsonInput(''); 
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
              <p className="text-xs text-slate-500">Paste a JSON list or object to auto-generate a full book.</p>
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
              placeholder='Paste JSON here... (e.g., { "pages": [{ "prompt": "Cat" }] } or just [{ "prompt": "Cat" }])'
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
import React, { useState } from 'react';
import { X, Copy, Check, FileJson } from 'lucide-react';
import { GeneratedImage } from '../types';

interface JsonExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: GeneratedImage[];
}

const JsonExportModal: React.FC<JsonExportModalProps> = ({ isOpen, onClose, images }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Construct the PDF assembly compatible JSON structure
  const exportData = {
    metadata: {
      title: "My Coloring Book",
      author: "ColorCraft AI User",
      generatedAt: new Date().toISOString(),
      totalPages: images.length,
      tool: "ColorCraft AI"
    },
    settings: {
      pageSize: "A4",
      orientation: "portrait",
      margin: "0.5in"
    },
    pages: images.map((img, index) => ({
      pageNumber: index + 1,
      id: img.id,
      prompt: img.prompt,
      style: img.style,
      createdTimestamp: img.createdAt,
      imageData: img.url // Full Base64 string for embedding
    }))
  };

  const jsonString = JSON.stringify(exportData, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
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
              <FileJson className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Export Book JSON</h3>
              <p className="text-xs text-slate-500">Template for PDF assembly & multi-page output</p>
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
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
            <p className="font-semibold">Ready for assembly</p>
            <p className="opacity-90 mt-1">
              This JSON object contains all your generated images (Base64 encoded) and metadata. 
              You can feed this into a PDF generation script or store it to re-create this collection later.
            </p>
          </div>

          <div className="relative flex-grow border border-slate-200 rounded-xl bg-slate-50 overflow-hidden group">
            <textarea
              readOnly
              value={jsonString}
              className="w-full h-full p-4 font-mono text-xs text-slate-600 resize-none outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500/50 bg-transparent"
              spellCheck={false}
            />
            
            {/* Floating Copy Button (Desktop) */}
            <div className="absolute top-2 right-2 hidden sm:block">
              <button
                onClick={handleCopy}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium shadow-sm transition-all
                  ${copied 
                    ? 'bg-green-50 text-green-700 border border-green-200' 
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-indigo-600'
                  }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy JSON'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-white flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleCopy}
            className="sm:hidden px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy to Clipboard'}
          </button>
          <button
             onClick={handleCopy}
             className="hidden sm:flex px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors items-center gap-2 shadow-lg shadow-indigo-500/20"
          >
             {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
             {copied ? 'Copied!' : 'Copy to Clipboard'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default JsonExportModal;
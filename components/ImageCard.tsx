import React from 'react';
import { GeneratedImage } from '../types';
import { Download, Trash2, Printer, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface ImageCardProps {
  image: GeneratedImage;
  onDelete: (id: string) => void;
}

const ImageCard: React.FC<ImageCardProps> = ({ image, onDelete }) => {
  
  const handleDownload = () => {
    if (!image.url) return;
    const link = document.createElement('a');
    link.href = image.url;
    link.download = `colorcraft-${image.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    if (!image.url) return;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Coloring Page - ColorCraft AI</title>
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
            <img src="${image.url}" onload="window.print();window.close()" />
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const status = image.status || 'success'; // Default to success for old data

  if (status === 'pending' || status === 'generating') {
    return (
      <div className="group relative bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm h-full flex flex-col">
        <div className="aspect-[3/4] w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-3">
          {status === 'generating' ? (
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          ) : (
            <RefreshCw className="w-8 h-8 text-slate-300" />
          )}
          
          <div className="text-sm font-medium text-slate-700">
            {status === 'generating' ? 'Creating Artwork...' : 'Waiting in Queue...'}
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 px-4">
            {image.prompt}
          </p>
        </div>
        
        <div className="p-4 border-t border-slate-100 mt-auto bg-slate-50/50">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {status}
            </span>
             <button 
                onClick={() => onDelete(image.id)}
                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                title="Cancel"
              >
                <Trash2 className="w-4 h-4" />
              </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
       <div className="group relative bg-white rounded-2xl border border-red-200 overflow-hidden shadow-sm h-full flex flex-col">
        <div className="aspect-[3/4] w-full bg-red-50 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <div className="text-sm font-medium text-red-700">Generation Failed</div>
          <p className="text-xs text-red-600/80 line-clamp-3 px-4">
            {image.errorMessage || "Unknown error occurred"}
          </p>
        </div>
        
        <div className="p-4 border-t border-red-100 mt-auto">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">
              Error
            </span>
             <button 
                onClick={() => onDelete(image.id)}
                className="text-red-400 hover:text-red-600 transition-colors p-1"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
      <div className="aspect-[3/4] w-full bg-slate-100 relative overflow-hidden">
        {image.url ? (
          <img 
            src={image.url} 
            alt={image.prompt}
            className="w-full h-full object-contain p-4 group-hover:scale-[1.02] transition-transform duration-500" 
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
             <div className="text-center">
               <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
               <span className="text-xs">Image Missing</span>
             </div>
          </div>
        )}
        
        {/* Hover Overlay Actions */}
        {image.url && (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300 flex items-end justify-center pb-6 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto">
            <div className="flex gap-2 scale-90 group-hover:scale-100 transition-all duration-300">
              <button 
                onClick={handlePrint}
                className="bg-white p-3 rounded-full text-slate-700 shadow-lg hover:text-indigo-600 hover:scale-110 transition-all"
                title="Print"
              >
                <Printer className="w-5 h-5" />
              </button>
              <button 
                onClick={handleDownload}
                className="bg-indigo-600 p-3 rounded-full text-white shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:scale-110 transition-all"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100">
        <div className="flex justify-between items-start gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 line-clamp-1" title={image.prompt}>
              {image.prompt}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {new Date(image.createdAt).toLocaleDateString()}
            </p>
          </div>
          <button 
            onClick={() => onDelete(image.id)}
            className="text-slate-400 hover:text-red-500 transition-colors p-1"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCard;
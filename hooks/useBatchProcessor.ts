import { useState, useEffect, useRef, Dispatch, SetStateAction } from 'react';
import { GeneratedImage, ArtStyle } from '../types';
import { generateColoringPage } from '../services/geminiService';

interface UseBatchProcessorProps {
  images: GeneratedImage[];
  setImages: Dispatch<SetStateAction<GeneratedImage[]>>;
  isQueuePaused: boolean;
  batchDelayMs?: number;
}

export const useBatchProcessor = ({
  images,
  setImages,
  isQueuePaused,
  batchDelayMs = 1000
}: UseBatchProcessorProps) => {
  const isBatchProcessing = useRef(false);
  const isComponentMounted = useRef(true);
  const prevActiveCount = useRef(0);
  const [batchTotal, setBatchTotal] = useState(0);

  // Mount tracking for safety in async operations
  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
    };
  }, []);

  // Calculated Stats
  const pendingCount = images.filter(img => img.status === 'pending').length;
  const generatingCount = images.filter(img => img.status === 'generating').length;
  const activeCount = pendingCount + generatingCount;
  const isProcessingBatch = activeCount > 0;

  // Track Batch Progress (Total count logic)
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

  // The Processor Loop
  useEffect(() => {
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
        if (isComponentMounted.current) await new Promise(resolve => setTimeout(resolve, batchDelayMs));
        
        // Check mount again after delay
        if (!isComponentMounted.current) {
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
        if (isComponentMounted.current) {
          setImages(prev => prev.map(img => 
            img.id === itemToProcess.id ? { ...img, url, status: 'success' } : img
          ));
        }
      } catch (err: any) {
        console.error("Batch processing error", err);
        if (isComponentMounted.current) {
          setImages(prev => prev.map(img => 
            img.id === itemToProcess.id ? { ...img, status: 'error', errorMessage: err.message } : img
          ));
        }
      } finally {
        // 7. Release Lock
        isBatchProcessing.current = false;
      }
    };

    processQueue();

    // No cleanup function needed for the async process itself as we use refs for safety
  }, [images, isQueuePaused, batchDelayMs, setImages]);

  return {
    batchTotal,
    batchProgress,
    pendingCount,
    generatingCount,
    activeCount,
    isProcessingBatch
  };
};
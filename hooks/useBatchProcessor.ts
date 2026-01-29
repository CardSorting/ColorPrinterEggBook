import { useState, useEffect, useRef, Dispatch, SetStateAction, useCallback } from 'react';
import { GeneratedImage, ArtStyle } from '../types';
import { generateColoringPage } from '../services/geminiService';
import { saveImage } from '../services/storage';

interface UseBatchProcessorProps {
  images: GeneratedImage[];
  setImages: Dispatch<SetStateAction<GeneratedImage[]>>;
  isQueuePaused: boolean;
  batchDelayMs?: number;
}

// Safer buffer with timeout
const preloadImageBuffer = (url: string, timeoutMs = 8000): Promise<void> => {
  return new Promise((resolve) => {
    let isResolved = false;
    const img = new Image();
    
    const done = () => {
      if (!isResolved) {
        isResolved = true;
        img.onload = null;
        img.onerror = null;
        img.src = '';
        resolve();
      }
    };

    img.onload = done;
    img.onerror = done;
    
    setTimeout(() => {
        if (!isResolved) done();
    }, timeoutMs);

    img.src = url;
  });
};

export const useBatchProcessor = ({
  images,
  setImages,
  isQueuePaused,
  batchDelayMs = 2000
}: UseBatchProcessorProps) => {
  const isProcessingRef = useRef(false);
  const isComponentMounted = useRef(true);
  const queuePausedRef = useRef(isQueuePaused); 
  const [batchTotal, setBatchTotal] = useState(0);
  
  // Keep a ref to images to avoid stale closures in the async recursive function
  const imagesRef = useRef(images);
  // Update ref on every render
  imagesRef.current = images;

  useEffect(() => {
    queuePausedRef.current = isQueuePaused;
    isComponentMounted.current = true;
    return () => { isComponentMounted.current = false; };
  }, [isQueuePaused]);

  const pendingCount = images.filter(img => img.status === 'pending').length;
  const generatingCount = images.filter(img => img.status === 'generating').length;
  const activeCount = pendingCount + generatingCount;
  
  const prevActiveCount = useRef(0);
  useEffect(() => {
    const diff = activeCount - prevActiveCount.current;
    if (activeCount === 0) {
      setBatchTotal(0);
    } else {
       if (diff > 0) {
         setBatchTotal(prev => (prev === 0 ? activeCount : prev + diff));
       }
    }
    prevActiveCount.current = activeCount;
  }, [activeCount]);

  const batchProgress = batchTotal > 0 ? Math.round(((batchTotal - activeCount) / batchTotal) * 100) : 0;

  const processNextItem = useCallback(async () => {
    if (queuePausedRef.current || !isComponentMounted.current) {
        isProcessingRef.current = false;
        return;
    }
    
    // Find the next pending item synchronously from the ref (latest state)
    // This prevents the race condition where `setImages` hasn't run yet but code continues
    const pending = imagesRef.current.find(img => img.status === 'pending');
    
    if (!pending) {
        isProcessingRef.current = false;
        return;
    }

    const currentItem = pending;

    // Mark as generating
    setImages(prev => prev.map(img => 
        img.id === currentItem.id ? { ...img, status: 'generating' } : img
    ));

    const startTime = Date.now();

    try {
        let styleToUse = ArtStyle.SIMPLE;
        const normalizedStyle = currentItem.style.toLowerCase();
        if (normalizedStyle.includes('detailed') || normalizedStyle.includes('realistic')) styleToUse = ArtStyle.DETAILED;
        else if (normalizedStyle.includes('mandala')) styleToUse = ArtStyle.MANDALA;
        else if (normalizedStyle.includes('anime')) styleToUse = ArtStyle.ANIME;

        const url = await generateColoringPage(currentItem.prompt, styleToUse);

        const generationTime = Date.now() - startTime;
        const remainingDelay = Math.max(0, batchDelayMs - generationTime);

        await Promise.all([
            preloadImageBuffer(url),
            new Promise(resolve => setTimeout(resolve, remainingDelay))
        ]);

        if (!isComponentMounted.current) return;

        const successItem: GeneratedImage = { 
            ...currentItem, 
            url, 
            status: 'success',
            errorMessage: undefined 
        };
        await saveImage(successItem);

        setImages(prev => prev.map(img => 
            img.id === currentItem.id ? successItem : img
        ));

    } catch (err: any) {
        console.error("Batch processing error", err);
        
        if (isComponentMounted.current) {
            // RETRY LOGIC
            const currentRetries = currentItem.retries || 0;
            const errorMsg = err.message || "Unknown error";
            
            const isSafetyError = errorMsg.includes("SAFETY") || errorMsg.includes("blocked");
            const canRetry = !isSafetyError && currentRetries < 3;

            if (canRetry) {
                console.log(`Auto-retrying item ${currentItem.id} (Attempt ${currentRetries + 1}/3)`);
                const backoffTime = 2000 * (currentRetries + 1);
                
                const retryItem: GeneratedImage = { 
                    ...currentItem, 
                    status: 'pending', // Re-queue
                    retries: currentRetries + 1,
                    errorMessage: `Retrying... (${currentRetries + 1}/3)` 
                };
                
                await saveImage(retryItem);
                setImages(prev => prev.map(img => 
                    img.id === currentItem.id ? retryItem : img
                ));
                
                await new Promise(resolve => setTimeout(resolve, backoffTime));
            } else {
                // HARD FAILURE
                const errorItem: GeneratedImage = { 
                    ...currentItem, 
                    status: 'error', 
                    errorMessage: errorMsg.replace("SAFETY:", "Safety Block:").replace("TIMEOUT:", "Timed out") 
                };
                await saveImage(errorItem);
                
                setImages(prev => prev.map(img => 
                    img.id === currentItem.id ? errorItem : img
                ));
                
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }
    }

    // Recursive call
    if (isComponentMounted.current) {
        setTimeout(() => {
            processNextItem();
        }, 100);
    }

  }, [setImages, batchDelayMs]); // Stable dependencies

  useEffect(() => {
    if (isProcessingRef.current || isQueuePaused) return;

    const hasPending = images.some(img => img.status === 'pending');
    if (hasPending) {
        isProcessingRef.current = true;
        processNextItem();
    }
  }, [images, isQueuePaused, processNextItem]);

  return {
    batchTotal,
    batchProgress,
    pendingCount,
    generatingCount,
    activeCount,
    isProcessingBatch: activeCount > 0
  };
};
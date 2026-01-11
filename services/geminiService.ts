import { GoogleGenAI } from "@google/genai";
import { ArtStyle } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates a coloring book page based on the theme and style.
 */
export const generateColoringPage = async (
  theme: string,
  style: ArtStyle
): Promise<string> => {
  
  // Construct a specialized prompt for coloring pages
  const basePrompt = `
    Create a black and white coloring book page image.
    Subject: ${theme}.
    Style: ${style}.
    
    Strict Guidelines:
    - OUTPUT AN IMAGE, NOT TEXT.
    - Pure black lines on white background.
    - No colors, no shading, no grayscale.
    - High contrast line art.
    - Center the subject.
  `;

  // Specific nuances based on style
  let styleNuance = "";
  switch (style) {
    case ArtStyle.SIMPLE:
      styleNuance = "Bold, thick outlines. Simple geometry. Minimal detail. Cute.";
      break;
    case ArtStyle.DETAILED:
      styleNuance = "Fine, intricate lines. High detail. Realistic.";
      break;
    case ArtStyle.MANDALA:
      styleNuance = "Symmetrical, geometric patterns. Mandala style.";
      break;
    case ArtStyle.ANIME:
      styleNuance = "Anime manga style line art. Clean ink.";
      break;
  }

  const finalPrompt = `${basePrompt} ${styleNuance}`;

  try {
    // Wrap the API call in a timeout race to prevent indefinite hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Generation timed out after 30 seconds")), 30000)
    );

    const apiCall = ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: '3:4',
        },
      },
    });

    const response: any = await Promise.race([apiCall, timeoutPromise]);

    // Check for safety blocks or empty content
    if (!response.candidates || response.candidates.length === 0) {
      throw new Error("No candidates returned. The request might have been blocked.");
    }

    const candidate = response.candidates[0];
    
    // Check finish reason
    if (candidate.finishReason && candidate.finishReason !== "STOP") {
      // Common reasons: SAFETY, RECITATION, etc.
      if (candidate.finishReason === "SAFETY") {
        throw new Error("Generation blocked by safety filters. Please try a different prompt.");
      }
      console.warn("Finish reason:", candidate.finishReason);
    }

    if (candidate.content && candidate.content.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          const mimeType = part.inlineData.mimeType || 'image/png';
          const base64Data = part.inlineData.data;
          return `data:${mimeType};base64,${base64Data}`;
        }
      }
    }

    throw new Error("The model generated text instead of an image. Please try again.");
  } catch (error: any) {
    console.error("Gemini Image Generation Error:", error);
    // enhance error message for UI
    if (error.message.includes("timed out")) {
      throw new Error("The request timed out. Please check your connection and try again.");
    }
    throw error;
  }
};
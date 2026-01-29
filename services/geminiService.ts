import { GoogleGenAI, Type } from "@google/genai";
import { ArtStyle } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface PageConcept {
  title: string;
  prompt: string;
}

/**
 * Generates a list of 30 distinct coloring book page concepts based on a theme.
 * Returns structured objects with titles and visual descriptions.
 */
export const generateBookConcepts = async (
  theme: string,
  style: ArtStyle
): Promise<PageConcept[]> => {
  const prompt = `
    You are a professional children's book illustrator and editor.
    Plan a complete 30-page coloring book based on the theme: "${theme}".
    The art style is: "${style}".
    
    Output a JSON list of 30 pages. For each page provide:
    1. "title": A short, catchy title for the page (e.g., "The Sleeping Fox").
    2. "prompt": A highly descriptive visual prompt for an AI image generator. 
       - Focus on the main subject and setting.
       - Do NOT mention "coloring page" or "black and white" here (that is added later).
       - Focus on the physical objects, composition, and mood.
    
    Requirements:
    - Maintain a cohesive narrative or thematic flow.
    - Vary the complexity and subjects (close-ups, wide shots).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pages: {
              type: Type.ARRAY,
              items: { 
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    prompt: { type: Type.STRING }
                },
                required: ["title", "prompt"]
              }
            }
          },
          required: ["pages"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No text returned from concept generation.");

    const parsed = JSON.parse(jsonText);
    
    if (parsed.pages && Array.isArray(parsed.pages)) {
      return parsed.pages.slice(0, 30);
    }

    throw new Error("Invalid JSON structure returned.");
  } catch (error) {
    console.error("Concept Generation Error:", error);
    throw new Error("Failed to brainstorm book concepts. Please try again.");
  }
};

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
    - White background is mandatory.
  `;

  // Specific nuances based on style
  let styleNuance = "";
  switch (style) {
    case ArtStyle.SIMPLE:
      styleNuance = "Bold, thick outlines. Simple geometry. Minimal detail. Cute. Easy to color.";
      break;
    case ArtStyle.DETAILED:
      styleNuance = "Fine, intricate lines. High detail. Realistic textures. Complex.";
      break;
    case ArtStyle.MANDALA:
      styleNuance = "Symmetrical, geometric patterns. Mandala style. Meditative.";
      break;
    case ArtStyle.ANIME:
      styleNuance = "Anime manga style line art. Clean ink. Expressive.";
      break;
  }

  const finalPrompt = `${basePrompt} ${styleNuance}`;

  try {
    // Wrap the API call in a timeout race
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("TIMEOUT")), 45000) // Increased to 45s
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
      throw new Error("BLOCKED: No candidates returned.");
    }

    const candidate = response.candidates[0];
    
    // Check finish reason
    if (candidate.finishReason && candidate.finishReason !== "STOP") {
      if (candidate.finishReason === "SAFETY") {
        throw new Error("SAFETY: Generation blocked by safety filters.");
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
    
    // Normalize errors for the retry logic
    if (error.message.includes("TIMEOUT")) {
      throw new Error("TIMEOUT: The request timed out.");
    }
    throw error;
  }
};
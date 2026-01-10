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
    Generate a high-quality, black and white coloring book page. 
    Subject: ${theme}.
    Style: ${style}.
    Requirements:
    - Pure black lines on a white background.
    - No grayscale, no shading, no colors.
    - Clean, continuous lines suitable for coloring.
    - High contrast.
    - Center the subject, leave some negative space.
  `;

  // Specific nuances based on style
  let styleNuance = "";
  switch (style) {
    case ArtStyle.SIMPLE:
      styleNuance = "Use thick, bold outlines. Simple shapes. Minimal details. Cute and friendly appearance.";
      break;
    case ArtStyle.DETAILED:
      styleNuance = "Use fine, intricate lines. High level of detail. Realistic proportions. Textures represented by lines.";
      break;
    case ArtStyle.MANDALA:
      styleNuance = "Symmetrical, geometric patterns. Repetitive intricate designs. Zen and meditative style.";
      break;
    case ArtStyle.ANIME:
      styleNuance = "Manga style line art. Expressive eyes (if characters). Dynamic poses. Clean ink lines.";
      break;
  }

  const finalPrompt = `${basePrompt} ${styleNuance}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: '3:4', // Portrait mostly for paper
        },
      },
    });

    // Extract image
    let imageUrl = '';
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64Data = part.inlineData.data;
          const mimeType = part.inlineData.mimeType || 'image/png';
          imageUrl = `data:${mimeType};base64,${base64Data}`;
          break; // Found the image
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image data found in the response.");
    }

    return imageUrl;
  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    throw error;
  }
};

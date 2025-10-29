import { GoogleGenAI, Modality, Type } from "@google/genai";
import { fileToBase64 } from "../helpers/file";
import { decode, decodeAudioData, audioBufferToWav } from "../helpers/audio";
import type { ChatMessage, StorySettings, NarrationSettings, Scene } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const generateImageFromPrompt = async (prompt: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { text: prompt },
      ],
    },
    config: {
        responseModalities: [Modality.IMAGE],
    },
  });
  
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      const base64ImageBytes: string = part.inlineData.data;
      return `data:image/png;base64,${base64ImageBytes}`;
    }
  }
  throw new Error("Image generation failed, no image data received.");
}

export const enhancePrompt = async (
  imageFile: File,
  prompt: string
): Promise<string> => {
  const base64Data = await fileToBase64(imageFile);
  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: imageFile.type,
    },
  };
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        imagePart,
        { text: `Based on the provided image, rewrite and enhance the following user's story prompt to be more descriptive and evocative. The result should be a short paragraph, between 3 and 8 lines. Directly output the new prompt without any extra text like "Here is the prompt:". The user's original prompt is: "${prompt}"` },
      ],
    },
  });
  return response.text;
};

export const generateScenesFromImage = async (
  imageFile: File,
  prompt: string,
  settings: StorySettings,
  onProgress: (current: number, total: number) => void,
): Promise<Scene[]> => {
  const base64Data = await fileToBase64(imageFile);
  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: imageFile.type,
    },
  };

  const sceneLength = Math.floor(settings.length / settings.numberOfScenes);
  const genreClause = settings.genre !== 'Default (AI Choice)' ? `a ${settings.genre}` : 'a';
  const languageClause = `in ${settings.language}`;

  let finalPrompt = `Based on the attached image and the user's prompt (if provided), generate a story with ${settings.numberOfScenes} scenes. The story should be ${genreClause} story ${languageClause}. For each scene, provide a 'storyPart' of approximately ${sceneLength} words and a detailed 'imagePrompt' for an AI image generator. The image prompt should describe the scene's characters, setting, and mood to create a visually consistent image. User's prompt: "${prompt || 'None provided. Create a story based solely on the image.'}"`;
  finalPrompt = finalPrompt.replace(/ a a /g, ' a ').trim();

  const storySchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        storyPart: {
          type: Type.STRING,
          description: `The text for this scene, about ${sceneLength} words.`,
        },
        imagePrompt: {
          type: Type.STRING,
          description: `A detailed prompt for an AI image generator to create an image for this scene.`,
        },
      },
      required: ["storyPart", "imagePrompt"],
    },
  };

  const storyResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, { text: finalPrompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: storySchema,
    },
  });

  const storyParts: { storyPart: string; imagePrompt: string }[] = JSON.parse(storyResponse.text.trim());

  const generatedScenes: Scene[] = [];
  let progressCount = 1;
  for (const part of storyParts) {
    onProgress(progressCount, storyParts.length);
    const imageUrl = await generateImageFromPrompt(part.imagePrompt);
    generatedScenes.push({
      text: part.storyPart,
      imageUrl: imageUrl,
    });
    progressCount++;
  }

  return generatedScenes;
};

export const readAloud = async (sceneText: string, imageFile: File, settings: NarrationSettings): Promise<string> => {
    const base64Data = await fileToBase64(imageFile);
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: imageFile.type,
      },
    };

    const moodResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                imagePart,
                { text: `Describe the mood and atmosphere of this image in one or two words (e.g., 'mysterious, somber', 'bright, cheerful').` },
            ],
        },
    });
    const mood = moodResponse.text.trim();

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this story extract in an expressive and engaging narrative voice that fits a '${mood}' mood: ${sceneText}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: settings.voice },
                },
            },
        },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data received from API.");
    }

    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        outputAudioContext,
        24000,
        1,
    );
    
    const wavBlob = audioBufferToWav(audioBuffer);
    return URL.createObjectURL(wavBlob);
};

export const chatWithBot = async (
  history: ChatMessage[],
  message: string
): Promise<string> => {
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    history: history.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    })),
  });

  const response = await chat.sendMessage({ message: message });
  return response.text;
};

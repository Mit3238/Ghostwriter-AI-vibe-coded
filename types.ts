export type MimeType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic' | 'image/heif';

export type ChatMessage = {
  role: 'user' | 'model';
  text: string;
};

export type StorySettings = {
  length: number; // in words
  genre: string;
  language: string;
  numberOfScenes: number;
};

export type NarrationSettings = {
  voice: string;
};

export type Scene = {
    text: string;
    imageUrl: string;
};

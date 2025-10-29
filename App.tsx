import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { StoryDisplay } from './components/StoryDisplay';
import { StoryPlayer } from './components/StoryPlayer';
import { StorySettingsModal } from './components/StorySettingsModal';
import { NarrationSettingsModal } from './components/NarrationSettingsModal';
import { generateScenesFromImage, readAloud, enhancePrompt } from './services/geminiService';
import { SparklesIcon, WriteIcon, LoadingSpinner, SettingsIcon } from './components/icons';
import type { StorySettings, NarrationSettings, Scene } from './types';

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [scenes, setScenes] = useState<Scene[] | null>(null);
  const [isLoadingStory, setIsLoadingStory] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);
  
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [storySettings, setStorySettings] = useState<StorySettings>({
    length: 200,
    genre: 'Default (AI Choice)',
    language: 'English',
    numberOfScenes: 3,
  });
  const [isStorySettingsOpen, setIsStorySettingsOpen] = useState(false);

  const [narrationSettings, setNarrationSettings] = useState<NarrationSettings>({
      voice: 'Kore',
  });
  const [isNarrationSettingsOpen, setIsNarrationSettingsOpen] = useState(false);

  // State for the new "Play Story" feature
  const [isGeneratingFullStoryAudio, setIsGeneratingFullStoryAudio] = useState(false);
  const [sceneAudioUrls, setSceneAudioUrls] = useState<string[]>([]);
  const [isPlayingStory, setIsPlayingStory] = useState(false);

  const handleImageUpload = (file: File, url: string) => {
    setImageFile(file);
    setImageUrl(url);
    setScenes(null);
    setStoryError(null);
    setAudioUrl(null);
    setAudioError(null);
  };

  const handleEnhancePrompt = async () => {
    if (!imageFile || !prompt) return;

    setIsEnhancingPrompt(true);
    try {
      const enhanced = await enhancePrompt(imageFile, prompt);
      setPrompt(enhanced);
    } catch (e) {
      console.error('Failed to enhance prompt', e);
    } finally {
      setIsEnhancingPrompt(false);
    }
  };

  const handleGenerateScenes = useCallback(async () => {
    if (!imageFile) {
      setStoryError('Please upload an image first.');
      return;
    }

    setIsLoadingStory(true);
    setLoadingMessage('Crafting your story plot...');
    setStoryError(null);
    setScenes(null);
    setAudioUrl(null);
    setAudioError(null);
    setSceneAudioUrls([]);

    const handleProgress = (current: number, total: number) => {
      setLoadingMessage(`Generating images for scene ${current} of ${total}...`);
    };

    try {
      const result = await generateScenesFromImage(
        imageFile,
        prompt,
        storySettings,
        handleProgress,
      );
      setScenes(result);
    } catch (e) {
      console.error(e);
      setStoryError('Failed to generate story. Please try again.');
    } finally {
      setIsLoadingStory(false);
      setLoadingMessage(null);
    }
  }, [imageFile, prompt, storySettings]);

  const handleGenerateNarration = async (sceneText: string) => {
    if (!imageFile) return;
    setIsGeneratingAudio(true);
    setAudioUrl(null);
    setAudioError(null);
    try {
      const url = await readAloud(sceneText, imageFile, narrationSettings);
      setAudioUrl(url);
    } catch (e) {
      console.error(e);
      setAudioError('Failed to generate narration. Please try again.');
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handlePlayStory = async () => {
    if (!scenes || scenes.length === 0 || !imageFile) return;

    // If audio is already generated for the current scenes, just play.
    if (sceneAudioUrls.length === scenes.length) {
      setIsPlayingStory(true);
      return;
    }

    setIsGeneratingFullStoryAudio(true);
    setAudioError(null);
    setLoadingMessage(`Generating narration for ${scenes.length} scenes...`);

    try {
      const audioPromises = scenes.map(scene => 
        readAloud(scene.text, imageFile, narrationSettings)
      );
      const urls = await Promise.all(audioPromises);
      setSceneAudioUrls(urls);
      setIsPlayingStory(true);
    } catch (e) {
      console.error(e);
      setStoryError("Failed to generate narration for the full story. Please try again.");
    } finally {
      setIsGeneratingFullStoryAudio(false);
      setLoadingMessage(null);
    }
  };
  
  const handleSceneChange = () => {
      setAudioUrl(null);
      setAudioError(null);
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans flex flex-col items-center p-4 sm:p-6 md:p-8 relative">
      <div className="w-full max-w-5xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">
            Ghostwriter AI
          </h1>
          <p className="text-gray-600 mt-2">
            Upload an image, craft a prompt, and let AI ghostwrite your next story.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="flex flex-col space-y-6 bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <ImageUploader onImageUpload={handleImageUpload} imageUrl={imageUrl} />
            
            <div>
              <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
                Your Story Prompt (Optional)
              </label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., 'A lone traveler discovers a hidden city...'"
                className={`w-full h-24 p-3 bg-gray-100 rounded-lg transition-all ${
                  isEnhancingPrompt
                    ? 'border-2 border-dashed border-indigo-400 animate-pulse cursor-wait'
                    : 'border-2 border-dashed border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-solid focus:border-indigo-500'
                }`}
                disabled={!imageFile || isEnhancingPrompt}
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                onClick={handleEnhancePrompt}
                disabled={!prompt || !imageFile || isEnhancingPrompt}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all w-full sm:w-auto bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isEnhancingPrompt ? <LoadingSpinner size="sm" /> : <SparklesIcon />}
                {isEnhancingPrompt ? 'Enhancing...' : 'Enhance Prompt'}
              </button>
              
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setIsStorySettingsOpen(true)}
                  disabled={!imageFile || isLoadingStory || isGeneratingFullStoryAudio}
                  className="p-2 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Story Settings"
                >
                  <SettingsIcon />
                </button>
                <button
                  onClick={handleGenerateScenes}
                  disabled={!imageFile || isLoadingStory || isGeneratingFullStoryAudio}
                  className="flex items-center justify-center gap-2 flex-grow bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 disabled:cursor-wait text-white font-bold py-2 px-6 rounded-lg transition-transform transform hover:scale-105"
                >
                  <WriteIcon />
                  {isLoadingStory ? 'Writing...' : 'Generate Story'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <StoryDisplay
              scenes={scenes}
              isLoading={isLoadingStory}
              loadingMessage={loadingMessage}
              storyError={storyError}
              audioUrl={audioUrl}
              audioError={audioError}
              isGeneratingAudio={isGeneratingAudio}
              onGenerateNarration={handleGenerateNarration}
              onOpenNarrationSettings={() => setIsNarrationSettingsOpen(true)}
              onSceneChange={handleSceneChange}
              onPlayStory={handlePlayStory}
              isGeneratingFullStoryAudio={isGeneratingFullStoryAudio}
            />
          </div>
        </main>
      </div>
      <StorySettingsModal 
        isOpen={isStorySettingsOpen}
        onClose={() => setIsStorySettingsOpen(false)}
        settings={storySettings}
        onSettingsChange={setStorySettings}
      />
      <NarrationSettingsModal
        isOpen={isNarrationSettingsOpen}
        onClose={() => setIsNarrationSettingsOpen(false)}
        settings={narrationSettings}
        onSettingsChange={setNarrationSettings}
      />
      {isPlayingStory && scenes && sceneAudioUrls.length === scenes.length && (
        <StoryPlayer
          scenes={scenes}
          audioUrls={sceneAudioUrls}
          onClose={() => setIsPlayingStory(false)}
        />
      )}
    </div>
  );
};

export default App;
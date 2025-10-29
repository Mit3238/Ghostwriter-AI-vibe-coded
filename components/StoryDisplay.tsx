import React, { useState, useEffect } from 'react';
import { ReadAloudIcon, LoadingSpinner, ErrorIcon, DownloadIcon, SettingsIcon, LeftArrowIcon, RightArrowIcon, PlayStoryIcon } from './icons';
import type { Scene } from '../types';

interface StoryDisplayProps {
  scenes: Scene[] | null;
  isLoading: boolean;
  loadingMessage: string | null;
  storyError: string | null;
  audioUrl: string | null;
  audioError: string | null;
  isGeneratingAudio: boolean;
  onGenerateNarration: (sceneText: string) => void;
  onOpenNarrationSettings: () => void;
  onSceneChange: () => void;
  onPlayStory: () => void;
  isGeneratingFullStoryAudio: boolean;
}

export const StoryDisplay: React.FC<StoryDisplayProps> = ({
  scenes,
  isLoading,
  loadingMessage,
  storyError,
  audioUrl,
  audioError,
  isGeneratingAudio,
  onGenerateNarration,
  onOpenNarrationSettings,
  onSceneChange,
  onPlayStory,
  isGeneratingFullStoryAudio,
}) => {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);

  useEffect(() => {
    setCurrentSceneIndex(0);
  }, [scenes]);

  useEffect(() => {
    if(scenes) {
        onSceneChange();
    }
  }, [currentSceneIndex, scenes, onSceneChange]);

  const currentScene = scenes?.[currentSceneIndex];

  const formattedStory = currentScene?.text.split('\n').map((paragraph, index) => (
    <p key={index} className="mb-4">
      {paragraph}
    </p>
  ));

  const goToNextScene = () => {
    if (scenes && currentSceneIndex < scenes.length - 1) {
      setCurrentSceneIndex(currentSceneIndex + 1);
    }
  };

  const goToPrevScene = () => {
    if (currentSceneIndex > 0) {
      setCurrentSceneIndex(currentSceneIndex - 1);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 gap-2 flex-wrap">
        <h2 className="text-xl font-bold text-gray-800">Your Story</h2>
        <div className="flex items-center gap-2">
            <button
              onClick={() => currentScene && onGenerateNarration(currentScene.text)}
              disabled={!currentScene || isGeneratingAudio || isGeneratingFullStoryAudio}
              className="flex items-center gap-2 px-3 py-2 bg-gray-200 rounded-lg text-sm font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isGeneratingAudio ? <LoadingSpinner size="sm"/> : <ReadAloudIcon />}
              <span>{isGeneratingAudio ? 'Generating...' : 'Narrate Scene'}</span>
            </button>

            <button
              onClick={onOpenNarrationSettings}
              disabled={isGeneratingAudio || isGeneratingFullStoryAudio}
              className="p-2 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Narration Settings"
            >
              <SettingsIcon />
            </button>
            
            <button
                onClick={onPlayStory}
                disabled={!scenes || scenes.length < 1 || isGeneratingFullStoryAudio || isGeneratingAudio}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 rounded-lg text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isGeneratingFullStoryAudio ? <LoadingSpinner size="sm"/> : <PlayStoryIcon />}
                <span>{isGeneratingFullStoryAudio ? 'Preparing...' : 'Play Story'}</span>
              </button>
        </div>
      </div>
      <div className="flex-grow bg-gray-50 p-4 rounded-lg overflow-y-auto min-h-[300px] prose prose-p:text-gray-800 relative">
        {(isLoading || storyError || !scenes || isGeneratingFullStoryAudio) && (
            <div className="absolute inset-0 bg-gray-50/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg z-10">
                {(isLoading || isGeneratingFullStoryAudio) && (
                <>
                    <LoadingSpinner size="lg" />
                    {loadingMessage && <p className="mt-4 text-gray-600">{loadingMessage}</p>}
                </>
                )}
                {storyError && !isLoading && !isGeneratingFullStoryAudio && (
                <div className="flex flex-col items-center justify-center text-red-500">
                    <ErrorIcon />
                    <p className="mt-2 text-center">{storyError}</p>
                </div>
                )}
                {!isLoading && !storyError && !scenes && !isGeneratingFullStoryAudio && (
                <div className="flex items-center justify-center h-full text-gray-500">
                    <p>Your generated story will appear here...</p>
                </div>
                )}
            </div>
        )}
        
        {currentScene && (
          <div>
            <img src={currentScene.imageUrl} alt={`Scene ${currentSceneIndex + 1}`} className="w-full h-48 object-cover rounded-lg mb-4" />
            <div>{formattedStory}</div>
          </div>
        )}
      </div>

       {scenes && scenes.length > 1 && (
        <div className="flex justify-between items-center mt-4">
          <button onClick={goToPrevScene} disabled={currentSceneIndex === 0} className="flex items-center gap-2 px-4 py-2 bg-gray-200 rounded-lg text-sm font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed">
            <LeftArrowIcon />
            Previous
          </button>
          <span className="text-sm font-medium text-gray-600">
            Scene {currentSceneIndex + 1} of {scenes.length}
          </span>
          <button onClick={goToNextScene} disabled={currentSceneIndex === scenes.length - 1} className="flex items-center gap-2 px-4 py-2 bg-gray-200 rounded-lg text-sm font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed">
            Next
            <RightArrowIcon />
          </button>
        </div>
      )}

      {(audioUrl || audioError) && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-bold text-gray-800 mb-2">Scene Narration</h3>
          {audioError && !isGeneratingFullStoryAudio && (
             <div className="flex items-center text-red-500">
                <ErrorIcon />
                <p className="ml-2 text-sm">{audioError}</p>
             </div>
          )}
          {audioUrl && (
            <div className='flex items-center gap-4'>
              <audio controls src={audioUrl} className="w-full"></audio>
              <a href={audioUrl} download={`scene_${currentSceneIndex + 1}_narration.wav`} className="flex-shrink-0 p-2 bg-gray-200 hover:bg-gray-300 rounded-full" aria-label="Download narration">
                <DownloadIcon />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

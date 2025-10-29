import React, { useState, useEffect, useRef } from 'react';
import type { Scene } from '../types';
import { CloseIcon, ReplayIcon, DownloadIcon } from './icons';

interface StoryPlayerProps {
  scenes: Scene[];
  audioUrls: string[];
  onClose: () => void;
}

export const StoryPlayer: React.FC<StoryPlayerProps> = ({ scenes, audioUrls, onClose }) => {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (isFinished) return;

    const audioEl = audioRef.current;
    if (!audioEl) return;

    const handleAudioEnd = () => {
      if (currentSceneIndex < scenes.length - 1) {
        setCurrentSceneIndex(prev => prev + 1);
      } else {
        setIsFinished(true);
      }
    };

    audioEl.src = audioUrls[currentSceneIndex];
    audioEl.play().catch(e => console.error("Audio playback failed:", e));
    audioEl.addEventListener('ended', handleAudioEnd);

    // Stop audio if component is unmounted
    return () => {
      audioEl.removeEventListener('ended', handleAudioEnd);
      if (!audioEl.paused) {
          audioEl.pause();
      }
    };
  }, [currentSceneIndex, scenes, audioUrls, isFinished]);

  const handleReplay = () => {
    setIsFinished(false);
    setCurrentSceneIndex(0);
  };

  const handleDownloadText = () => {
    const fullText = scenes.map((scene, i) => `--- SCENE ${i + 1} ---\n\n${scene.text}`).join('\n\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'story_script.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const currentScene = scenes[currentSceneIndex];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <style>{`
        .animate-fade-in {
          animation: fadeIn 0.5s ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
      <div className="w-full h-full animate-fade-in">
        <button onClick={onClose} className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors z-50 p-2 bg-black/30 rounded-full">
            <CloseIcon />
        </button>

        <audio ref={audioRef} className="hidden" />

        {!isFinished ? (
            <div className="relative w-full h-full flex items-center justify-center">
            <img 
                src={currentScene.imageUrl} 
                alt={`Scene ${currentSceneIndex + 1}`} 
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
            />
            <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                    Scene {currentSceneIndex + 1} of {scenes.length}
                </div>
            </div>
        ) : (
            <div className="text-white text-center flex flex-col items-center justify-center h-full gap-6">
                <div className="bg-gray-800/50 p-8 rounded-2xl">
                    <h2 className="text-3xl font-bold">Story Finished</h2>
                    <p className="text-gray-300 mt-2 mb-6">You can now download the story assets.</p>
                    
                    <div className="bg-gray-700/50 p-4 rounded-lg w-full max-w-md max-h-60 overflow-y-auto">
                        <h3 className="font-bold mb-3 text-lg">Download Assets</h3>
                        <div className="space-y-3">
                            <button onClick={handleDownloadText} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 rounded-lg font-semibold hover:bg-purple-700 transition-colors">
                                <DownloadIcon /> Download Full Script (.txt)
                            </button>
                            {scenes.map((scene, index) => (
                                <details key={index} className="bg-gray-600/50 rounded-lg p-2 text-left">
                                    <summary className="font-semibold cursor-pointer">Scene {index + 1}</summary>
                                    <div className="flex justify-around items-center pt-3">
                                        <a href={scene.imageUrl} download={`scene_${index + 1}_image.png`} className="text-sm text-indigo-300 hover:underline">Download Image</a>
                                        <a href={audioUrls[index]} download={`scene_${index + 1}_audio.wav`} className="text-sm text-indigo-300 hover:underline">Download Audio</a>
                                    </div>
                                </details>
                            ))}
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleReplay}
                    className="flex items-center gap-2 px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                >
                    <ReplayIcon /> Replay Story
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

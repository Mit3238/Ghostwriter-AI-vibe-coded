import React from 'react';
import type { StorySettings } from '../types';
import { CloseIcon } from './icons';

interface StorySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StorySettings;
  onSettingsChange: (newSettings: StorySettings) => void;
}

const genres = ['Default (AI Choice)', 'Horror', 'Adventure', 'Sci-Fi', 'Fantasy', 'Romance', 'Mystery', 'Comedy'];
const languages = ['English', 'Gujarati', 'Hindi', 'Chinese', 'Spanish', 'French', 'Italian', 'Japanese', 'Punjabi', 'Bhojpuri'];

export const StorySettingsModal: React.FC<StorySettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange }) => {
  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    onSettingsChange({
      ...settings,
      [name]: name === 'length' || name === 'numberOfScenes' ? parseInt(value, 10) : value,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md flex flex-col border border-gray-200" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Story Generation Settings</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <CloseIcon />
          </button>
        </header>
        <main className="p-6 space-y-6">
          <div>
            <label htmlFor="numberOfScenes" className="block text-sm font-medium text-gray-700 mb-2">
              Number of Scenes: <span className="font-bold">{settings.numberOfScenes}</span>
            </label>
            <input
              type="range"
              id="numberOfScenes"
              name="numberOfScenes"
              min="2"
              max="10"
              step="1"
              value={settings.numberOfScenes}
              onChange={handleChange}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
          </div>
          <div>
            <label htmlFor="length" className="block text-sm font-medium text-gray-700 mb-2">
              Total Story Length: <span className="font-bold">{settings.length} words</span>
            </label>
            <input
              type="range"
              id="length"
              name="length"
              min="100"
              max="1000"
              step="50"
              value={settings.length}
              onChange={handleChange}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
          </div>
          <div>
            <label htmlFor="genre" className="block text-sm font-medium text-gray-700 mb-2">
              Genre
            </label>
            <select
              id="genre"
              name="genre"
              value={settings.genre}
              onChange={handleChange}
              className="w-full p-2 bg-gray-100 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            >
              {genres.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
              Language
            </label>
            <select
              id="language"
              name="language"
              value={settings.language}
              onChange={handleChange}
              className="w-full p-2 bg-gray-100 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            >
              {languages.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </main>
        <footer className="p-4 border-t border-gray-200 flex justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg">
                Done
            </button>
        </footer>
      </div>
    </div>
  );
};

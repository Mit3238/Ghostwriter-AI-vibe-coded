import React from 'react';
import type { NarrationSettings } from '../types';
import { CloseIcon } from './icons';

interface NarrationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: NarrationSettings;
  onSettingsChange: (newSettings: NarrationSettings) => void;
}

const voices = [
    { id: 'Kore', name: 'Narrator (Female, Expressive)' },
    { id: 'Puck', name: 'Narrator (Male, Calm)' },
    { id: 'Zephyr', name: 'Narrator (Female, Friendly)' },
    { id: 'Charon', name: 'Narrator (Male, Deep)' },
];

export const NarrationSettingsModal: React.FC<NarrationSettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange }) => {
  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSettingsChange({ voice: e.target.value });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md flex flex-col border border-gray-200" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Narration Settings</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <CloseIcon />
          </button>
        </header>
        <main className="p-6 space-y-6">
          <div>
            <label htmlFor="voice" className="block text-sm font-medium text-gray-700 mb-2">
              Voice
            </label>
            <select
              id="voice"
              name="voice"
              value={settings.voice}
              onChange={handleChange}
              className="w-full p-2 bg-gray-100 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            >
              {voices.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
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

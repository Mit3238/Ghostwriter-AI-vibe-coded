import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality } from '@google/genai';
import { decode, decodeAudioData, createBlob } from '../helpers/audio';
import { CloseIcon, MicrophoneIcon, StopIcon, BotIcon, UserIcon, LoadingSpinner } from './icons';

interface LiveConversationProps {
  onClose: () => void;
}

type TranscriptItem = {
    role: 'user' | 'model';
    text: string;
}

const API_KEY = process.env.API_KEY;

export const LiveConversation: React.FC<LiveConversationProps> = ({ onClose }) => {
    const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
    const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
    const [error, setError] = useState<string | null>(null);

    const sessionRef = useRef<LiveSession | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const transcriptEndRef = useRef<HTMLDivElement>(null);
    
    let nextStartTime = 0;
    const sources = new Set<AudioBufferSourceNode>();

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    const startConversation = async () => {
        if (!API_KEY) {
            setError('API key is not configured.');
            setStatus('error');
            return;
        }
        setStatus('connecting');
        setError(null);
        setTranscript([]);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            const ai = new GoogleGenAI({ apiKey: API_KEY });
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus('listening');
                        const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        processorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        handleServerMessage(message);
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        setError('A session error occurred. Please try again.');
                        setStatus('error');
                        stopConversation();
                    },
                    onclose: () => {
                        // The connection is closed.
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: 'You are a friendly and helpful creative assistant. Keep your answers concise.',
                },
            });
            sessionRef.current = await sessionPromise;
        } catch (err) {
            console.error('Failed to start conversation:', err);
            setError('Could not access microphone. Please check permissions and try again.');
            setStatus('error');
        }
    };

    const handleServerMessage = async (message: LiveServerMessage) => {
        if (message.serverContent?.outputTranscription) {
            const text = message.serverContent.outputTranscription.text;
            setTranscript(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'model') {
                    last.text += text;
                    return [...prev.slice(0, -1), last];
                }
                return [...prev, { role: 'model', text }];
            });
        }
        
        if (message.serverContent?.inputTranscription) {
            const text = message.serverContent.inputTranscription.text;
            setTranscript(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'user') {
                    last.text += text;
                    return [...prev.slice(0, -1), last];
                }
                return [...prev, { role: 'user', text }];
            });
        }
        
        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (base64Audio) {
            setStatus('speaking');
            const outputContext = outputAudioContextRef.current!;
            nextStartTime = Math.max(nextStartTime, outputContext.currentTime);
            const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputContext,
                24000,
                1
            );
            const source = outputContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputContext.destination);
            source.addEventListener('ended', () => {
                sources.delete(source);
                if (sources.size === 0) {
                    setStatus('listening');
                }
            });
            source.start(nextStartTime);
            nextStartTime += audioBuffer.duration;
            sources.add(source);
        }
    };
    
    const stopConversation = () => {
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if(processorRef.current){
            processorRef.current.disconnect();
            processorRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close();
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close();
        }
        sources.forEach(source => source.stop());
        sources.clear();
        setStatus('idle');
    };

    const handleClose = () => {
        stopConversation();
        onClose();
    };

    useEffect(() => {
        return () => {
            stopConversation();
        };
    }, []);

    const getStatusText = () => {
        switch (status) {
            case 'connecting': return 'Connecting...';
            case 'listening': return 'Listening...';
            case 'speaking': return 'AI is speaking...';
            case 'error': return 'Error';
            default: return 'Ready to start';
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg h-[80vh] flex flex-col border border-gray-200">
                <header className="flex items-center justify-between p-4 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-gray-900">Live Conversation</h2>
                    <button onClick={handleClose} className="text-gray-500 hover:text-gray-800">
                        <CloseIcon />
                    </button>
                </header>

                <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50">
                    {transcript.length === 0 && (
                        <div className="flex items-center justify-center h-full text-gray-500">
                           <p>Press the microphone to start the conversation.</p>
                        </div>
                    )}
                    {transcript.map((item, index) => (
                        <div key={index} className={`flex items-start gap-3 ${item.role === 'user' ? 'justify-end' : ''}`}>
                            {item.role === 'model' && <div className="w-8 h-8 flex-shrink-0 bg-purple-500 rounded-full flex items-center justify-center text-white"><BotIcon /></div>}
                            <div className={`max-w-xs md:max-w-md px-4 py-2 rounded-2xl ${item.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                <p className="text-sm whitespace-pre-wrap">{item.text}</p>
                            </div>
                            {item.role === 'user' && <div className="w-8 h-8 flex-shrink-0 bg-gray-400 rounded-full flex items-center justify-center text-white"><UserIcon /></div>}
                        </div>
                    ))}
                     <div ref={transcriptEndRef} />
                </div>

                <footer className="p-4 border-t border-gray-200 flex flex-col items-center justify-center gap-3">
                    <button
                        onClick={status === 'idle' || status === 'error' ? startConversation : stopConversation}
                        className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-colors ${
                            status === 'listening' || status === 'speaking' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                        }`}
                        disabled={status === 'connecting'}
                    >
                        {status === 'connecting' && <LoadingSpinner />}
                        {(status === 'listening' || status === 'speaking') && <StopIcon />}
                        {(status === 'idle' || status === 'error') && <MicrophoneIcon />}
                    </button>
                    <p className="text-sm text-gray-600 h-5">{getStatusText()}</p>
                    {error && <p className="text-sm text-red-500">{error}</p>}
                </footer>
            </div>
        </div>
    );
};

'use client';

import { Button } from '@/components/button';
import { isActiveState, RecorderState, RecordTranscribe, Token } from '@soniox/speech-to-text-web';
import React, { useState, useRef, useEffect, useCallback } from 'react';

export default function AIInterview() {
  const { state, finalTokens, nonFinalTokens, startTranscription, stopTranscription, cancelTranscription } = useTranscribe();
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [dictationStopped, setDictationStopped] = useState(false);
  const [enabledUsers, setEnabledUsers] = useState({
    user1: true,
    user2: false,
    user3: false
  });
  const [recognizedVoices, setRecognizedVoices] = useState({
    user1: false,
    user2: false,
    user3: false
  });
  const [isRecognizing, setIsRecognizing] = useState<string | null>(null);
  const [recognitionCountdown, setRecognitionCountdown] = useState(5);
  const [aggressiveFiltering, setAggressiveFiltering] = useState(false);
  const [useSimpleTranscription, setUseSimpleTranscription] = useState(false);
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  const [speakerTags, setSpeakerTags] = useState<{[key: string]: string}>({});
  const [enabledSpeakers, setEnabledSpeakers] = useState<{[key: string]: boolean}>({});
  const [showSpeakerDropdown, setShowSpeakerDropdown] = useState(false);
  const chatDisplayRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  // Function to get count of enabled users
  const getEnabledUsersCount = () => {
    return Object.values(enabledUsers).filter(Boolean).length;
  };

  // Function to check if a voice should be transcribed based on enabled users
  const shouldTranscribeVoice = (voiceContent: string) => {
    // Check if all users are disabled
    if (getEnabledUsersCount() === 0) return false;
    
    // For now, we'll implement a simple approach:
    // If any user is excluded (recognized), we'll filter out some content
    // This is a simplified version - in a real system you'd have voice biometrics
    
    const hasExcludedUsers = Object.values(recognizedVoices).some(Boolean);
    
    if (hasExcludedUsers) {
      // Simple heuristic: if content is very short or seems like background noise, exclude it
      // This is a basic approach - you can enhance this with actual voice recognition
      if (voiceContent.trim().length < 3) return false;
      
      // You could add more sophisticated filtering here:
      // - Voice pattern matching
      // - Audio fingerprinting
      // - Speaker identification
    }
    
    return true;
  };

  // Simple transcription filtering - just basic noise reduction
  const getFilteredTranscription = () => {
    if (isTyping || dictationStopped) return '';
    
    const allTokens = [...finalTokens, ...nonFinalTokens];
    
    // Simple approach: just join tokens and do basic cleanup
    return allTokens.map(token => token.text).join(' ');
  };

  // Function to check if transcription should be allowed
  const shouldAllowTranscription = () => {
    // If all users are disabled, don't allow transcription
    if (getEnabledUsersCount() === 0) return false;
    
    // Always allow transcription for now
    return true;
  };

  // Override the transcription start to check if it should be allowed
  const handleStartTranscriptionWithCheck = () => {
    if (!shouldAllowTranscription()) {
      alert('Please enable at least one user voice before starting transcription.');
      return;
    }
    
    // Clear previous transcription when starting new session
    setTypedText('');
    setDictationStopped(false);
    // Pass speaker diarization setting based on current mode
    startTranscription(!useSimpleTranscription);
  };

  // Simple transcription - no complex blocking
  const getBlockedTranscription = () => {
    if (isTyping || dictationStopped) return '';
    
    const allTokens = [...finalTokens, ...nonFinalTokens];
    return allTokens.map(token => token.text).join(' ');
  };

  // Simple speaker identification - just return a default
  const identifySpeaker = useCallback((text: string, existingSpeakers: Set<string>): string => {
    return 'User_1';
  }, []);

  // Function to check if a speaker should be transcribed - always true for now
  const shouldTranscribeSpeaker = useCallback((speakerId: string): boolean => {
    return true;
  }, []);

  // Use speaker diarization for transcription or simple transcription based on user preference
  const getSimpleTranscription = useCallback(() => {
    if (isTyping || dictationStopped) return '';
    
    // Filter out tokens from disabled speakers BEFORE processing
    const allTokens = [...finalTokens, ...nonFinalTokens];
    const enabledTokens = allTokens.filter(token => {
      const speakerId = token.speaker || 'Speaker_1';
      return enabledSpeakers[speakerId] !== false; // Default to true if not explicitly disabled
    });
    
    // Use EXACTLY the same approach as normal dictation in transcribe.tsx
    return enabledTokens.map(token => token.text).join(''); // NO SPACE - exactly like transcribe.tsx
  }, [finalTokens, nonFinalTokens, isTyping, dictationStopped, enabledSpeakers]);

  // Always filter by enabled speakers regardless of mode - now returns clean dictation
  const getFilteredTranscriptionBySpeakers = useCallback(() => {
    if (isTyping || dictationStopped) return '';
    
    // Filter out tokens from disabled speakers BEFORE processing
    const allTokens = [...finalTokens, ...nonFinalTokens];
    const enabledTokens = allTokens.filter(token => {
      const speakerId = token.speaker || 'Speaker_1';
      return enabledSpeakers[speakerId] !== false; // Default to true if not explicitly disabled
    });
    
    // Always return clean dictation text - no speaker labels
    return enabledTokens.map(token => token.text).join('');
  }, [finalTokens, nonFinalTokens, isTyping, dictationStopped, enabledSpeakers]);

  const filteredTranscriptionText = getFilteredTranscriptionBySpeakers();
  const displayText = typedText + filteredTranscriptionText;

  // Auto-scroll to bottom when content changes
  useEffect(() => {
    if (chatDisplayRef.current) {
      chatDisplayRef.current.scrollTop = chatDisplayRef.current.scrollHeight;
    }
  }, [displayText]);



  const handleStartTranscription = () => {
    setDictationStopped(false);
    startTranscription(!useSimpleTranscription);
  };

  const handleStopTranscription = () => {
    stopTranscription();
    cancelTranscription();
    setDictationStopped(true);
    setTimeout(() => {
      cancelTranscription();
    }, 100);
  };

  const handleClearAll = () => {
    setTypedText('');
    setDictationStopped(true);
    
    if (isActiveState(state)) {
      stopTranscription();
      cancelTranscription();
    }
    
    setTimeout(() => {
      startTranscription(!useSimpleTranscription);
    }, 200);
  };

  const toggleUser = (userId: keyof typeof enabledUsers) => {
    setEnabledUsers(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const startVoiceRecognition = (userId: string) => {
    if (isRecognizing) return; // Prevent multiple recognitions
    
    setIsRecognizing(userId);
    setRecognitionCountdown(5);
    
    // Start a separate recognition recording (don't interfere with main transcription)
    // For now, we'll simulate voice recognition without affecting the main system
    // In a real implementation, this would use a separate audio stream
    
    // Start countdown
    countdownRef.current = setInterval(() => {
      setRecognitionCountdown(prev => {
        if (prev <= 1) {
          // Recognition complete
          clearInterval(countdownRef.current!);
          setIsRecognizing(null);
          setRecognizedVoices(prev => ({ ...prev, [userId]: true }));
          // Automatically disable this user's voice
          setEnabledUsers(prev => ({ ...prev, [userId]: false }));
          
          // Tag this user with a speaker ID for diarization
          const speakerId = `Excluded_${userId}`;
          setSpeakerTags(prev => ({ ...prev, [userId]: speakerId }));
          
          return 5;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const skipVoiceRecognition = (userId: string) => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }
    
    setIsRecognizing(null);
    setRecognitionCountdown(5);
    setRecognizedVoices(prev => ({ ...prev, [userId]: true }));
    // Automatically disable this user's voice
    setEnabledUsers(prev => ({ ...prev, [userId]: false }));
  };

  // Function to reset voice recognition and allow all voices again
  const resetVoiceRecognition = () => {
    setRecognizedVoices({
      user1: false,
      user2: false,
      user3: false
    });
    setEnabledUsers({
      user1: true,
      user2: false,
      user3: false
    });
    setAggressiveFiltering(false);
    setUseSimpleTranscription(false);
    setShowDebugInfo(false);
    setSpeakerTags({});
    setEnabledSpeakers({});
  };

  // Function to toggle speaker enable/disable
  const toggleSpeaker = (speakerId: string) => {
    setEnabledSpeakers(prev => ({
      ...prev,
      [speakerId]: !prev[speakerId]
    }));
  };

  // Function to get unique speakers from current tokens
  const getCurrentSpeakers = () => {
    const allTokens = [...finalTokens, ...nonFinalTokens];
    const uniqueSpeakers = new Set(allTokens.map(token => token.speaker).filter(Boolean));
    return Array.from(uniqueSpeakers);
  };

  // Function to enable all speakers
  const enableAllSpeakers = () => {
    const currentSpeakers = getCurrentSpeakers();
    const newEnabledSpeakers: {[key: string]: boolean} = {};
    currentSpeakers.forEach(speaker => {
      if (speaker) {
        newEnabledSpeakers[speaker] = true;
      }
    });
    setEnabledSpeakers(newEnabledSpeakers);
  };

  // Function to disable all speakers
  const disableAllSpeakers = () => {
    const currentSpeakers = getCurrentSpeakers();
    const newEnabledSpeakers: {[key: string]: boolean} = {};
    currentSpeakers.forEach(speaker => {
      if (speaker) {
        newEnabledSpeakers[speaker] = false;
      }
    });
    setEnabledSpeakers(newEnabledSpeakers);
  };

  // Cleanup countdown on unmount
  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  const getUserLabel = (userId: string) => {
    switch (userId) {
      case 'user1': return 'Interviewer Voice';
      case 'user2': return 'Student Voice';
      case 'user3': return 'Other Voices';
      default: return 'User Voice';
    }
  };

  const getUserColor = (userId: string) => {
    switch (userId) {
      case 'user1': return 'blue';
      case 'user2': return 'green';
      case 'user3': return 'purple';
      default: return 'gray';
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Section - Speech to Text (25%) */}
      <div className="w-1/4 bg-white border-r border-gray-200 p-6 flex flex-col">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">AI Interview</h1>
          <p className="text-gray-600 text-sm">Speech-to-Text Panel</p>
        </div>

        {/* Chat Messages Display Area */}
        <div className="flex-1 mb-4 bg-gray-50 rounded-lg border-2 border-gray-200 overflow-hidden">
          <div className="h-full overflow-y-auto p-4 space-y-3" ref={chatDisplayRef}>
            {displayText ? (
              <div className="text-gray-800 font-mono text-sm leading-relaxed whitespace-pre-wrap">
                {displayText}
              </div>
            ) : (
              <div className="text-gray-500 text-center py-8">
                Speech will appear here as users complete their sentences...
              </div>
            )}
          </div>
        </div>

        {/* Speech Detection Textarea */}
        <div className="mb-4">
          <textarea
            value={filteredTranscriptionText}
            readOnly
            placeholder="Speech from enabled users will appear here as they speak..."
            className="w-full h-32 resize-none border-2 border-green-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-green-300 text-gray-800 font-mono text-sm leading-relaxed bg-green-50"
          />
          <div className="text-xs text-gray-500 mt-1 text-center">
            This area shows real-time speech detection from enabled users
          </div>
        </div>

        {/* Control Buttons */}
        <div className="space-y-3">
          {isActiveState(state) ? (
            <Button 
              onClick={handleStopTranscription} 
              disabled={state === 'FinishingProcessing'} 
              className="w-full bg-red-500 hover:bg-red-600 text-white border-red-400 focus:ring-red-400"
            >
              ✋ Stop Recording
            </Button>
          ) : (
            <Button 
              onClick={handleStartTranscriptionWithCheck} 
              disabled={getEnabledUsersCount() === 0}
              className={`w-full ${
                getEnabledUsersCount() === 0 
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                  : 'bg-blue-500 hover:bg-blue-600 text-white border-blue-400 focus:ring-blue-400'
              }`}
            >
              🎙️ Start Recording
            </Button>
          )}
          
          <Button 
            onClick={handleClearAll}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300 focus:ring-gray-400"
          >
            🗑️ Clear Text
          </Button>

          {/* Speaker Management Dropdown */}
          <div className="relative">
            <Button 
              onClick={() => setShowSpeakerDropdown(!showSpeakerDropdown)}
              className="w-full bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-300 focus:ring-gray-400"
            >
              🎤 Manage Speakers
            </Button>
            
            {showSpeakerDropdown && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
                <div className="p-3 border-b border-gray-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Speaker Control</span>
                    <div className="flex gap-2">
                      <button
                        onClick={enableAllSpeakers}
                        className="text-xs px-2 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded"
                      >
                        Enable All
                      </button>
                      <button
                        onClick={disableAllSpeakers}
                        className="text-xs px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded"
                      >
                        Disable All
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="p-3">
                  {getCurrentSpeakers().length > 0 ? (
                    getCurrentSpeakers().map((speaker, index) => {
                      if (!speaker) return null;
                      const speakerId = `Speaker_${index + 1}`;
                      const isEnabled = enabledSpeakers[speaker] !== false; // Default to true
                      
                      return (
                        <div key={speaker} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                          <span className="text-sm text-gray-700">{speakerId}</span>
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              onChange={() => toggleSpeaker(speaker)}
                              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                            />
                            <span className="ml-2 text-sm text-gray-600">
                              {isEnabled ? 'Enabled' : 'Disabled'}
                            </span>
                          </label>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-sm text-gray-500 text-center py-4">
                      No speakers detected yet. Start recording to see speakers.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Status Indicator */}
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
              isActiveState(state) ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
            }`}></div>
            <span className="text-sm text-gray-600">
              {isActiveState(state) ? 'Recording...' : 'Ready'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {isActiveState(state) ? 'Transcribing speech in real-time' : 'Click Start Recording to begin'}
          </p>
          
          {/* Simple Mode Status */}
          {isActiveState(state) && useSimpleTranscription && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-xs text-green-600 font-medium">
                ✓ Simple Mode: Clean transcription like normal dictation
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Speech-to-text without speaker separation
              </p>
            </div>
          )}

          {/* Speaker Count Display */}
          {isActiveState(state) && !useSimpleTranscription && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-xs text-blue-600 font-medium">
                🎤 Active Speakers: {(() => {
                  const allTokens = [...finalTokens, ...nonFinalTokens];
                  const uniqueSpeakers = new Set(allTokens.map(token => token.speaker).filter(Boolean));
                  return Math.min(uniqueSpeakers.size, 4);
                })()}
              </p>
            </div>
          )}

          {/* Debug Information */}
          {showDebugInfo && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-xs text-purple-600 font-medium">
                🔍 Debug Information
              </p>
              <div className="text-xs text-gray-500 mt-1 space-y-1">
                <div>Final Tokens: {finalTokens.length}</div>
                <div>Non-Final Tokens: {nonFinalTokens.length}</div>
                <div>Total Tokens: {finalTokens.length + nonFinalTokens.length}</div>
                {finalTokens.length > 0 && (
                  <div className="mt-2">
                    <div className="font-medium">Sample Tokens:</div>
                    {finalTokens.slice(0, 3).map((token, index) => (
                      <div key={index} className="ml-2 text-xs">
                        "{token.text}" (Speaker: {token.speaker || 'None'})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Section - Empty Area (75%) */}
      <div className="w-3/4 bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 mx-auto mb-6 bg-gray-200 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">Interview Area</h2>
          <p className="text-gray-500">This space is reserved for future AI interview features</p>
        </div>
      </div>
    </div>
  );
}

function useTranscribe() {
  const recordTranscribe = useRef<RecordTranscribe>(null);

  if (recordTranscribe.current == null) {
    recordTranscribe.current = new RecordTranscribe({
      webSocketUri: `${process.env.NEXT_PUBLIC_SONIOX_WSS_HOST_SPEECH_TO_TEXT}/transcribe-websocket`,
      apiKey: async () => {
        const response = await fetch('/api/get-temporary-api-key', {
          method: 'POST',
        });
        const { apiKey } = await response.json();
        return apiKey;
      },
    });
  }

  const [state, setState] = useState<RecorderState>('Init');
  const [finalTokens, setFinalTokens] = useState<Token[]>([]);
  const [nonFinalTokens, setNonFinalTokens] = useState<Token[]>([]);

  const startTranscription = useCallback(async (enableSpeakerDiarization: boolean = true) => {
    if (isActiveState(state)) {
      return;
    }
    
    setFinalTokens([]);
    setNonFinalTokens([]);

    recordTranscribe.current?.start({
      model: 'stt-rt-preview-v2',
      
      // Force English transcription - EXACTLY like transcribe.tsx
      languageHints: ['en'],
      context: 'This is an English conversation. Please transcribe in English only.',
      enableSpeakerDiarization: enableSpeakerDiarization, // Only enable when needed
      onFinished: () => {
        console.log('transcription finished');
      },
      onStarted: () => {
        console.log('transcription started');
      },
      onError: (status, message, code) => {
        // Handle specific error codes gracefully
        if (String(status).includes('408')) {
          console.warn('Soniox request timeout - this is usually temporary. Retrying...');
          // Don't log as error for timeouts - they're common and usually resolve themselves
        } else if (String(status).includes('500') || String(status).includes('502') || String(status).includes('503') || String(status).includes('504')) {
          console.error('Soniox server error:', status, message, code);
        } else if (String(status).includes('400') || String(status).includes('401') || String(status).includes('403') || String(status).includes('404')) {
          console.warn('Soniox client error:', status, message, code);
        } else {
          console.log('Soniox info:', status, message, code);
        }
      },
      // Update local state to show current recorder state - EXACTLY like transcribe.tsx
      onStateChange({ newState }) {
        setState(newState);
      },
      // handle final/non-final tokens here - EXACTLY like transcribe.tsx
      // keep previous final, append new final and always override all non-final
      onPartialResult(result) {
        const newFinalTokens: Token[] = [];
        const newNonFinalTokens: Token[] = [];

        for (const token of result.tokens) {
          if (token.is_final) {
            newFinalTokens.push(token);
          } else {
            newNonFinalTokens.push(token);
          }
        }

        setFinalTokens((previousTokens) => [...previousTokens, ...newFinalTokens]);
        setNonFinalTokens(newNonFinalTokens);
      },
    });
  }, [state]);

  const stopTranscription = useCallback(() => {
    recordTranscribe.current?.stop();
  }, []);

  const cancelTranscription = useCallback(() => {
    recordTranscribe.current?.cancel();
  }, []);

  useEffect(() => {
    return () => {
      recordTranscribe.current?.cancel();
    };
  }, []);

  return {
    startTranscription,
    stopTranscription,
    cancelTranscription,
    state,
    finalTokens,
    nonFinalTokens,
  };
}
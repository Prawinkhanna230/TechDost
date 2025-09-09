'use client';

import { Button } from '@/components/button';
import { isActiveState, RecorderState, RecordTranscribe, Token } from '@soniox/speech-to-text-web';
import React, { useState, useRef, useEffect, useCallback } from 'react';

export default function TranscribeMicrophone() {
  const { state, finalTokens, nonFinalTokens, startTranscription, stopTranscription, cancelTranscription } = useTranscribe();
  const [typedText, setTypedText] = useState('');
  const [textSize, setTextSize] = useState(16);
  const [isTyping, setIsTyping] = useState(false);
  const [dictationStopped, setDictationStopped] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [textBoxHeight, setTextBoxHeight] = useState(400); // New state for text box height
  const [textBoxWidth, setTextBoxWidth] = useState(800); // New state for text box width
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resizeHandleRef = useRef<HTMLDivElement>(null);

  // Combine typed text with transcription results (only if not typing and dictation not stopped)
  const transcriptionText = (isTyping || dictationStopped) ? '' : [...finalTokens, ...nonFinalTokens].map(token => token.text).join('');
  const displayText = typedText + transcriptionText;

  // Auto-scroll to bottom when content changes
  useEffect(() => {
    if (autoScroll && textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [displayText, autoScroll]);

  // Keyboard shortcut for starting dictation (Cmd+Z on Mac)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if Cmd+Z is pressed (Mac) or Ctrl+Z (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault(); // Prevent default Cmd+Z behavior (undo)
        
        // Only start dictation if it's not already running
        if (!isActiveState(state)) {
          handleStartTranscription();
        }
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [state]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    
    setIsTyping(true);
    setDictationStopped(true); // Mark dictation as stopped permanently
    
    // If user starts typing while dictation is active, stop dictation completely
    if (isActiveState(state)) {
      stopTranscription();
      cancelTranscription();
    }
    
    setTypedText(newValue);
    
    // Reset typing flag after a delay, but keep dictation stopped
    setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  const handleStartTranscription = () => {
    // Clear transcription results when starting new transcription
    setDictationStopped(false); // Allow new dictation
    startTranscription();
  };

  const handleStopTranscription = () => {
    stopTranscription();
    cancelTranscription();
    setDictationStopped(true); // Mark dictation as stopped
    // Force clear any pending transcription data
    setTimeout(() => {
      cancelTranscription();
    }, 100);
  };

  const handleClearAll = () => {
    setTypedText('');
    setDictationStopped(true); // Mark dictation as stopped
    
    // Stop transcription if it's active before clearing
    if (isActiveState(state)) {
      stopTranscription();
      cancelTranscription();
    }
    
    // Clear transcription results by calling startTranscription which clears the tokens
    setTimeout(() => {
      startTranscription();
    }, 200);
  };

  const handleTextSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setTextSize(parseInt(e.target.value));
  };

  const toggleAutoScroll = () => {
    setAutoScroll(!autoScroll);
  };

  // Handle text box resizing
  const handleMouseDown = useCallback((e: React.MouseEvent, direction: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw') => {
    e.preventDefault();
    setIsResizing(true);
    setResizeDirection(direction);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !textareaRef.current || !resizeDirection) return;
    
    const rect = textareaRef.current.getBoundingClientRect();
    const containerRect = textareaRef.current.parentElement?.getBoundingClientRect();
    
    if (!containerRect) return;
    
    let newHeight = textBoxHeight;
    let newWidth = textBoxWidth;
    
    // Calculate new dimensions based on resize direction
    switch (resizeDirection) {
      case 'n': // North (top)
        newHeight = rect.bottom - e.clientY;
        break;
      case 's': // South (bottom)
        newHeight = e.clientY - rect.top;
        break;
      case 'e': // East (right)
        newWidth = e.clientX - rect.left;
        break;
      case 'w': // West (left)
        newWidth = rect.right - e.clientX;
        break;
      case 'ne': // Northeast (top-right)
        newHeight = rect.bottom - e.clientY;
        newWidth = e.clientX - rect.left;
        break;
      case 'nw': // Northwest (top-left)
        newHeight = rect.bottom - e.clientY;
        newWidth = rect.right - e.clientX;
        break;
      case 'se': // Southeast (bottom-right)
        newHeight = e.clientY - rect.top;
        newWidth = e.clientX - rect.left;
        break;
      case 'sw': // Southwest (bottom-left)
        newHeight = e.clientY - rect.top;
        newWidth = rect.right - e.clientX;
        break;
    }
    
    // Apply minimum constraints
    if (newHeight > 200) {
      setTextBoxHeight(newHeight);
    }
    if (newWidth > 300) {
      setTextBoxWidth(newWidth);
    }
  }, [isResizing, resizeDirection, textBoxHeight, textBoxWidth]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
    setResizeDirection(null);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      {/* Textarea with resize handles on all sides */}
      <div className="relative inline-block">
        <textarea
          ref={textareaRef}
          value={displayText}
          onChange={handleTextChange}
          placeholder="Start typing or use the microphone to dictate..."
          className="rounded-lg border-2 border-blue-200 bg-white py-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-300 text-gray-800"
          style={{ 
            fontFamily: 'monospace',
            lineHeight: '1.6',
            overflowY: 'auto',
            paddingLeft: '10px',
            paddingRight: '10px',
            fontSize: `${textSize}px`,
            height: `${textBoxHeight}px`,
            width: `${textBoxWidth}px`
          }}
        />
        
        {/* Top resize handle */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 'n')}
          className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-2 cursor-n-resize flex items-center justify-center group"
        >
          <div className="w-4 h-1 bg-blue-300 group-hover:bg-blue-500 rounded-full transition-colors"></div>
        </div>

        {/* Right resize handle */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 'e')}
          className="absolute top-1/2 right-0 transform -translate-y-1/2 w-2 h-8 cursor-e-resize flex items-center justify-center group"
        >
          <div className="w-1 h-4 bg-blue-300 group-hover:bg-blue-500 rounded-full transition-colors"></div>
        </div>

        {/* Bottom resize handle */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 's')}
          className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-2 cursor-s-resize flex items-center justify-center group"
        >
          <div className="w-4 h-1 bg-blue-300 group-hover:bg-blue-500 rounded-full transition-colors"></div>
        </div>

        {/* Left resize handle */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 'w')}
          className="absolute top-1/2 left-0 transform -translate-y-1/2 w-2 h-8 cursor-w-resize flex items-center justify-center group"
        >
          <div className="w-1 h-4 bg-blue-300 group-hover:bg-blue-500 rounded-full transition-colors"></div>
        </div>

        {/* Corner resize handles */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 'nw')}
          className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize flex items-center justify-center group"
        >
          <div className="w-2 h-2 bg-blue-400 group-hover:bg-blue-600 rounded-full transition-colors"></div>
        </div>

        <div
          onMouseDown={(e) => handleMouseDown(e, 'ne')}
          className="absolute top-0 right-0 w-4 h-4 cursor-ne-resize flex items-center justify-center group"
        >
          <div className="w-2 h-2 bg-blue-400 group-hover:bg-blue-600 rounded-full transition-colors"></div>
        </div>

        <div
          onMouseDown={(e) => handleMouseDown(e, 'sw')}
          className="absolute bottom-0 left-0 w-4 h-4 cursor-sw-resize flex items-center justify-center group"
        >
          <div className="w-2 h-2 bg-blue-400 group-hover:bg-blue-600 rounded-full transition-colors"></div>
        </div>

        <div
          onMouseDown={(e) => handleMouseDown(e, 'se')}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize flex items-center justify-center group"
        >
          <div className="w-2 h-2 bg-blue-400 group-hover:bg-blue-600 rounded-full transition-colors"></div>
        </div>
      </div>

      {state === 'Error' ? <div className="text-red-500 text-sm md:text-base">Error occurred</div> : null}

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 flex-wrap">
        {isActiveState(state) ? (
          <Button onClick={handleStopTranscription} disabled={state === 'FinishingProcessing'} className="w-full sm:w-auto text-sm md:text-base py-2 md:py-2.5 bg-red-500 hover:bg-red-600 text-white border-2 border-red-400 focus:ring-2 focus:ring-red-400">
            ✋ Stop Dictation
          </Button>
        ) : (
          <Button onClick={handleStartTranscription} className="w-full sm:w-auto text-sm md:text-base py-2 md:py-2.5 bg-blue-500 hover:bg-blue-600 text-white border-2 border-blue-400 focus:ring-2 focus:ring-blue-400">
            🎙️ Start Dictation
          </Button>
        )}
        
        <Button 
          onClick={handleClearAll}
          className="w-full sm:w-auto bg-white hover:bg-gray-50 text-gray-700 border-2 border-blue-200 hover:border-blue-300 focus:ring-2 focus:ring-blue-400 text-sm md:text-base py-2 md:py-2.5"
        >
          🗑️ Clear All
        </Button>
      </div>

      {/* Text Size and Auto-scroll Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 flex-wrap">
        {/* Text Size Selector */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
          <label htmlFor="textSize" className="text-sm font-medium text-blue-700 whitespace-nowrap">
            Text Size:
          </label>
          <select
            id="textSize"
            value={textSize}
            onChange={handleTextSizeChange}
            className="w-full sm:w-auto rounded-md border-2 border-blue-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-300 text-gray-800"
          >
            {Array.from({ length: 100 }, (_, i) => i + 1).map(size => (
              <option key={size} value={size.toString()}>
                {size}px
              </option>
            ))}
          </select>
        </div>

        {/* Auto-scroll Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
          <label htmlFor="autoScroll" className="text-sm font-medium text-blue-700 whitespace-nowrap">
            Auto-scroll:
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleAutoScroll}
              className={`relative inline-flex h-7 w-12 sm:h-6 sm:w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 ${
                autoScroll ? 'bg-blue-500 border-2 border-blue-400' : 'bg-gray-200 border-2 border-blue-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 sm:h-4 sm:w-4 transform rounded-full bg-white transition-transform ${
                  autoScroll ? 'translate-x-6 sm:translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-sm text-blue-700">
              {autoScroll ? 'On' : 'Off'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function useTranscribe() {
  // Store RecordTranscribe instance in ref
  const recordTranscribe = useRef<RecordTranscribe>(null);

  // https://react.dev/reference/react/useRef#avoiding-recreating-the-ref-contents
  if (recordTranscribe.current == null) {
    recordTranscribe.current = new RecordTranscribe({
      webSocketUri: `${process.env.NEXT_PUBLIC_SONIOX_WSS_HOST_SPEECH_TO_TEXT}/transcribe-websocket`,

      // We could simply pass the API key directly, but we don't want to expose it to the client.
      // Instead, we generate a temporary API key and only pass ApiKeyGetter to the RecordTranscribe instance.
      // This allows us to start buffering requests even before API key is obtained and connection is established.
      apiKey: async () => {
        const response = await fetch('/api/get-temporary-api-key', {
          method: 'POST',
        });
        const { apiKey } = await response.json();
        return apiKey;
      },
    });
  }

  // On every state change, local state is also updated to render the latest state to the user
  const [state, setState] = useState<RecorderState>('Init');
  const [finalTokens, setFinalTokens] = useState<Token[]>([]);
  const [nonFinalTokens, setNonFinalTokens] = useState<Token[]>([]);

  const startTranscription = useCallback(async () => {
    // Don't start if already active
    if (isActiveState(state)) {
      return;
    }
    
    setFinalTokens([]);
    setNonFinalTokens([]);

    // Start the transcription.
    recordTranscribe.current?.start({
      model: 'stt-rt-preview-v2',
      
      // Force English transcription
      languageHints: ['en'],
      context: 'This is an English conversation. Please transcribe in English only.',
      onFinished: () => {
        console.log('transcription finished');
      },
      onStarted: () => {
        console.log('transcription started');
      },
      onError: (status, message, code) => {
        console.error(status, message, code);
      },
      // Update local state to show current recorder state
      onStateChange({ newState }) {
        setState(newState);
      },
      // handle final/non-final tokens here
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
    // Stop the transcription when the component unmounts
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
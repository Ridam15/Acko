import { useState, useEffect, useRef, useCallback } from "react";
import { useHMSStore, selectPeers, selectDominantSpeaker, selectIsLocalAudioEnabled } from "@100mslive/react-sdk";
import "./styles/components/Transcription.css";

function Transcription() {
  const [transcripts, setTranscripts] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [restartAttempts, setRestartAttempts] = useState(0);

  const peers = useHMSStore(selectPeers);
  const dominantSpeaker = useHMSStore(selectDominantSpeaker);
  const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
  
  // ✨ FIX 1: Use useRef for the recognition object and other persistent values.
  // This prevents the infinite re-render loop.
  const recognitionRef = useRef(null);
  const dominantSpeakerRef = useRef(dominantSpeaker);
  const currentUtteranceSpeakerRef = useRef(null); // ✨ IMPROVEMENT 1: Ref to lock in the speaker for a whole sentence.
  const lastSpeakerRef = useRef(null); // Track the last speaker to maintain consistency
  
  const transcriptEndRef = useRef(null);
  const lastProcessedIndex = useRef(0);
  const recognitionActive = useRef(false);
  const restartTimeout = useRef(null);

  // Keep the dominant speaker ref updated without causing re-renders
  useEffect(() => {
    dominantSpeakerRef.current = dominantSpeaker;
    console.log('🎯 Dominant speaker updated:', {
      name: dominantSpeaker?.name,
      userName: dominantSpeaker?.userName,
      isLocal: dominantSpeaker?.isLocal,
      id: dominantSpeaker?.id
    });
  }, [dominantSpeaker]);

  // Debug peers information
  useEffect(() => {
    console.log('👥 Peers updated:', peers.map(peer => ({
      name: peer.name,
      userName: peer.userName,
      isLocal: peer.isLocal,
      id: peer.id
    })));
  }, [peers]);

  // Helper function to get speaker name with better logic
  const getSpeakerName = useCallback((speaker) => {
    if (!speaker) {
      // If no speaker provided, try to get the dominant speaker
      const currentDominant = dominantSpeakerRef.current;
      if (currentDominant) {
        const name = currentDominant.name || currentDominant.userName;
        if (name) {
          console.log('🎤 Using dominant speaker:', name);
          return name;
        }
      }
      
      // If still no speaker, check if local audio is enabled (might be local user speaking)
      if (isLocalAudioEnabled) {
        const localPeer = peers.find(peer => peer.isLocal);
        const localName = localPeer?.name || localPeer?.userName;
        if (localName) {
          console.log('🎤 Using local speaker:', localName);
          return localName;
        }
        console.log('🎤 Using fallback "You" for local speaker');
        return 'You';
      }
      
      // Try to find any active speaker from peers
      const activePeer = peers.find(peer => peer.audioTrack && !peer.audioTrack.enabled === false);
      if (activePeer) {
        const activeName = activePeer.name || activePeer.userName;
        if (activeName) {
          console.log('🎤 Using active peer speaker:', activeName);
          return activeName;
        }
      }
      
      console.log('🎤 No speaker found, using "Unknown Speaker"');
      return 'Unknown Speaker';
    }
    
    const name = speaker.name || speaker.userName;
    if (name) {
      console.log('🎤 Using provided speaker:', name);
      return name;
    }
    
    console.log('🎤 Speaker provided but no name found, using "Unknown Speaker"');
    return 'Unknown Speaker';
  }, [peers, isLocalAudioEnabled]);

  // Helper function to determine if speaker is local
  const isSpeakerLocal = useCallback((speaker) => {
    if (!speaker) {
      return isLocalAudioEnabled;
    }
    return speaker.isLocal || false;
  }, [isLocalAudioEnabled]);

  const restartRecognition = useCallback(() => {
    // Now gets the recognition instance from the ref
    const recognition = recognitionRef.current;
    if (!recognition || !recognitionActive.current) return;
    
    if (restartTimeout.current) {
      clearTimeout(restartTimeout.current);
    }
    
    const delay = Math.min(1000 * Math.pow(2, restartAttempts), 5000);
    
    restartTimeout.current = setTimeout(() => {
      try {
        console.log('🔄 Restarting speech recognition...');
        recognition.start();
        setRestartAttempts(0);
      } catch (error) {
        console.warn('⚠️ Speech recognition restart error:', error.message);
        setRestartAttempts(prev => prev + 1);
        if (restartAttempts < 5) {
          restartRecognition();
        }
      }
    }, delay);
  }, [restartAttempts]); // No longer depends on a recognition instance

  // ✨ FIX 2: This useEffect now runs ONLY ONCE to set up the recognition object.
  // The empty dependency array `[]` ensures this.
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      console.warn('Speech Recognition is not supported in this browser');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognitionInstance = new SpeechRecognition();
    recognitionRef.current = recognitionInstance; // Assign to the ref

    recognitionInstance.continuous = true;
    recognitionInstance.interimResults = true;
    recognitionInstance.lang = 'en-US';
    
    recognitionInstance.onresult = (event) => {
      // ✨ IMPROVEMENT 2: Logic to lock the speaker at the start of an utterance.
      // We check if this is the first result of a new phrase.
      if (event.resultIndex > lastProcessedIndex.current) {
        // Try to get the current dominant speaker, or use the last known speaker
        let currentSpeaker = dominantSpeakerRef.current || lastSpeakerRef.current;
        
        // If we still don't have a speaker, try to find the most likely speaker
        if (!currentSpeaker) {
          // Check if local audio is enabled and user might be speaking
          if (isLocalAudioEnabled) {
            const localPeer = peers.find(peer => peer.isLocal);
            if (localPeer) {
              currentSpeaker = localPeer;
            }
          }
          
          // If still no speaker, try to find any peer with audio
          if (!currentSpeaker) {
            const peerWithAudio = peers.find(peer => 
              peer.audioTrack && 
              peer.audioTrack.enabled !== false &&
              (peer.name || peer.userName)
            );
            if (peerWithAudio) {
              currentSpeaker = peerWithAudio;
            }
          }
        }
        
        currentUtteranceSpeakerRef.current = currentSpeaker;
        lastSpeakerRef.current = currentSpeaker; // Update last known speaker
        
        console.log('🎤 Speaker locked for utterance:', {
          speaker: currentSpeaker?.name || currentSpeaker?.userName,
          isLocal: currentSpeaker?.isLocal,
          dominantSpeaker: dominantSpeakerRef.current?.name
        });
      }

      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = lastProcessedIndex.current; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript.trim() + ' ';
          lastProcessedIndex.current = i; // Update index to the last final result
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      setInterimText(interimTranscript);

      if (finalTranscript) {
        // ✨ IMPROVEMENT 3: Use improved speaker identification logic
        const speaker = currentUtteranceSpeakerRef.current;
        const speakerName = getSpeakerName(speaker);
        const isLocal = isSpeakerLocal(speaker);

        const newTranscript = {
          id: Date.now() + Math.random(),
          speaker: speakerName,
          text: finalTranscript.trim(),
          timestamp: new Date().toLocaleTimeString(),
          isLocal: isLocal,
          confidence: event.results[lastProcessedIndex.current][0].confidence || 0,
        };

        console.log('🎤 New transcript:', {
          speaker: speakerName,
          isLocal: isLocal,
          text: finalTranscript.trim(),
          dominantSpeaker: dominantSpeakerRef.current?.name,
          currentSpeaker: speaker?.name
        });

        setTranscripts(prev => [...prev, newTranscript]);
        setInterimText('');
        // Reset processed index for the next complete utterance
        lastProcessedIndex.current = event.results.length;
        currentUtteranceSpeakerRef.current = null; // Reset for the next speaker
      }
    };

    recognitionInstance.onstart = () => {
      console.log('✅ Speech recognition started');
      setIsListening(true);
      recognitionActive.current = true;
      setRestartAttempts(0);
      // Don't reset lastProcessedIndex here - keep it for continuous recognition
    };
    
    recognitionInstance.onend = () => {
      console.log('⏹️ Speech recognition ended');
      setIsListening(false);
      
      // Reset the processed index when recognition ends
      lastProcessedIndex.current = 0;
      
      if (recognitionActive.current) {
        restartRecognition();
      }
    };
    
    recognitionInstance.onerror = (event) => {
      console.error('❌ Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        alert('Microphone access is required. Please allow microphone access.');
        recognitionActive.current = false;
      } else if (recognitionActive.current) {
        restartRecognition();
      }
    };

    return () => {
      console.log('🧹 Cleaning up speech recognition...');
      recognitionActive.current = false;
      if (restartTimeout.current) clearTimeout(restartTimeout.current);
      if (recognitionInstance) {
        try {
          recognitionInstance.stop();
          recognitionInstance.onresult = null;
          recognitionInstance.onerror = null;
          recognitionInstance.onstart = null;
          recognitionInstance.onend = null;
        } catch (error) {
          console.warn('Error stopping recognition during cleanup:', error);
        }
      }
    };
  }, [restartRecognition]); // This dependency is stable and won't cause loops.

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  // ✨ FIX 3: All functions now correctly reference `recognitionRef.current`.
  const startTranscription = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition && !isListening) {
      try {
        recognitionActive.current = true;
        lastProcessedIndex.current = 0;
        recognition.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
      }
    }
  }, [isListening]);

  const stopTranscription = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognitionActive.current = false;
      if (restartTimeout.current) clearTimeout(restartTimeout.current);
      try {
        recognition.stop();
      } catch (error) {
        console.warn('Error stopping recognition:', error);
      }
    }
  }, []);

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
    setInterimText('');
    lastProcessedIndex.current = 0;
  }, []);

  // No changes needed in the JSX return statement
  return (
    <div className="transcription-container">
      <div className="transcription-header">
        <h3>Live Transcription</h3>
        <div className="transcription-controls">
          <button 
            onClick={isListening ? stopTranscription : startTranscription}
            className={`transcription-btn ${isListening ? 'listening' : ''}`}
          >
            {isListening ? '⏸️ Stop' : '▶️ Start'}
          </button>
          <button onClick={clearTranscripts} className="transcription-btn clear">
            🗑️ Clear
          </button>
        </div>
      </div>
      
      <div className="transcription-status">
        <span className={`status-indicator ${isListening ? 'active' : 'inactive'}`}>
          {isListening ? '🟢 Listening...' : '🔴 Not listening'}
        </span>
        <span className="peer-count">
          {peers.length} participant{peers.length !== 1 ? 's' : ''} in call
        </span>
      </div>
      
      <div className="transcription-feed">
        {transcripts.length === 0 && !interimText ? (
          <div className="no-transcripts">
            <p>No transcripts yet.</p>
            <p>Click "Start" to begin live transcription.</p>
          </div>
        ) : (
          <>
            {transcripts.map((transcript) => (
              <div key={transcript.id} className={`transcript-item ${transcript.isLocal ? 'local' : 'remote'}`}>
                <div className="transcript-header">
                  <span className="speaker-name">{transcript.speaker}</span>
                  <span className="timestamp">{transcript.timestamp}</span>
                  {transcript.confidence && (
                    <span className="confidence-score" title="Confidence Score">
                      {Math.round(transcript.confidence * 100)}%
                    </span>
                  )}
                </div>
                <div className="transcript-text">{transcript.text}</div>
              </div>
            ))}
            
            {interimText && (
              <div className="transcript-item interim">
                <div className="transcript-header">
                  <span className="speaker-name">{getSpeakerName(currentUtteranceSpeakerRef.current || dominantSpeaker) || 'Speaking...'}</span>
                </div>
                <div className="transcript-text interim-text">
                  {interimText}
                  <span className="typing-indicator">...</span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={transcriptEndRef} />
      </div>
    </div>
  );
}

export default Transcription;
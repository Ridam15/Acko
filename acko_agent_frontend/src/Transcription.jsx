import { useState, useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from "react";
import { 
  useHMSStore, 
  useHMSActions,
  selectPeers, 
  selectIsTranscriptionEnabled,
  selectIsTranscriptionAllowedByMode,
  selectPeerByID,
  HMSTranscriptionMode
} from "@100mslive/react-sdk";
import { useTranscript } from "@100mslive/react-sdk";
import "./styles/components/Transcription.css";

const Transcription = forwardRef(function Transcription(props, ref) {
  const [transcripts, setTranscripts] = useState([]);
  const [captionsActive, setCaptionsActive] = useState(false);
  const [interimTranscripts, setInterimTranscripts] = useState(new Map());
  
  const hmsActions = useHMSActions();
  const peers = useHMSStore(selectPeers);
  const isCaptionEnabled = useHMSStore(selectIsTranscriptionEnabled);
  const isTranscriptionAllowed = useHMSStore(
    selectIsTranscriptionAllowedByMode(HMSTranscriptionMode.CAPTION)
  );
  
  const transcriptEndRef = useRef(null);
  const transcriptMapRef = useRef(new Map()); // Track transcripts by peer_id + start time
  const hasStartedTranscription = useRef(false); // Track if we've started transcription

  // Helper function to get peer by ID
  const getPeerById = useCallback((peerId) => {
    return peers.find(peer => peer.id === peerId);
  }, [peers]);

  // Helper function to get speaker name
  const getSpeakerName = useCallback((peerId) => {
    const peer = getPeerById(peerId);
    if (!peer) return 'Unknown Speaker';
    
    const name = peer.name || peer.userName;
    if (!name) return 'Unknown Speaker';
    
    return name;
  }, [getPeerById]);

  // Helper function to check if speaker is local
  const isSpeakerLocal = useCallback((peerId) => {
    const peer = getPeerById(peerId);
    return peer?.isLocal || false;
  }, [getPeerById]);

  // Handle incoming transcripts from 100ms
  const handleTranscript = useCallback((data) => {
    if (!data || data.length === 0) return;

    console.log('📝 Received transcripts:', data);

    data.forEach((transcript) => {
      const { peer_id, transcript: text, final, start, end } = transcript;
      
      if (!text || text.trim() === '') return;

      const transcriptKey = `${peer_id}-${start}`;

      if (final) {
        // Final transcript - add to history
        const speakerName = getSpeakerName(peer_id);
        const isLocal = isSpeakerLocal(peer_id);
        
        const newTranscript = {
          id: transcriptKey,
          speaker: speakerName,
          text: text.trim(),
          timestamp: new Date().toLocaleTimeString(),
          isLocal: isLocal,
          start,
          end,
          peer_id
        };

        console.log('✅ Final transcript:', newTranscript);

        // Add to transcript history if not already present
        if (!transcriptMapRef.current.has(transcriptKey)) {
          transcriptMapRef.current.set(transcriptKey, newTranscript);
          setTranscripts(prev => [...prev, newTranscript]);
        }

        // Remove from interim transcripts
        setInterimTranscripts(prev => {
          const updated = new Map(prev);
          updated.delete(peer_id);
          return updated;
        });
      } else {
        // Interim transcript - show as real-time preview
        const speakerName = getSpeakerName(peer_id);
        const isLocal = isSpeakerLocal(peer_id);
        
        setInterimTranscripts(prev => {
          const updated = new Map(prev);
          updated.set(peer_id, {
            speaker: speakerName,
            text: text.trim(),
            isLocal: isLocal,
            peer_id
          });
          return updated;
        });
      }
    });
  }, [getSpeakerName, isSpeakerLocal]);

  // Use the 100ms transcript hook
  useTranscript({
    onTranscript: handleTranscript,
    handleError: (error) => {
      console.error('❌ Transcription error:', error);
    }
  });

  // Sync captions active state with actual transcription state
  useEffect(() => {
    setCaptionsActive(isCaptionEnabled);
    console.log('🎯 Caption enabled state:', isCaptionEnabled);
  }, [isCaptionEnabled]);

  // Auto-start transcription when both agent and client are present
  useEffect(() => {
    const startAutoTranscription = async () => {
      // Check if we have at least 2 peers (agent + client) and haven't started yet
      if (peers.length >= 2 && !hasStartedTranscription.current && isTranscriptionAllowed) {
        try {
          console.log('🎬 Auto-starting transcription - Both participants joined');
          await hmsActions.startTranscription({
            mode: HMSTranscriptionMode.CAPTION,
          });
          hasStartedTranscription.current = true;
          setCaptionsActive(true);
          console.log('✅ Auto-transcription started successfully');
        } catch (error) {
          console.error('❌ Error auto-starting transcription:', error);
        }
      }
    };

    startAutoTranscription();
  }, [peers.length, hmsActions, isTranscriptionAllowed]);

  // Auto-scroll to bottom when new transcripts arrive
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts, interimTranscripts]);

  // Start transcription
  const startTranscription = useCallback(async () => {
    try {
      console.log('▶️ Starting transcription...');
      await hmsActions.startTranscription({
        mode: HMSTranscriptionMode.CAPTION,
      });
      setCaptionsActive(true);
      console.log('✅ Transcription started successfully');
    } catch (error) {
      console.error('❌ Error starting transcription:', error);
      alert(`Failed to start transcription: ${error.message || 'Unknown error'}`);
    }
  }, [hmsActions]);

  // Stop transcription
  const stopTranscription = useCallback(async () => {
    try {
      console.log('⏸️ Stopping transcription...');
      await hmsActions.stopTranscription({
        mode: HMSTranscriptionMode.CAPTION,
      });
      setCaptionsActive(false);
      // Clear interim transcripts
      setInterimTranscripts(new Map());
      console.log('✅ Transcription stopped successfully');
    } catch (error) {
      console.error('❌ Error stopping transcription:', error);
      alert(`Failed to stop transcription: ${error.message || 'Unknown error'}`);
    }
  }, [hmsActions]);


  // Get transcript data as formatted text (with timestamps for local export)
  const getTranscriptData = useCallback(() => {
    if (transcripts.length === 0) {
      return '';
    }

    const exportText = transcripts
      .map(t => `[${t.timestamp}] ${t.speaker}: ${t.text}`)
      .join('\n\n');

    return exportText;
  }, [transcripts]);

  // Get transcript data in merged format for GCS (groups consecutive messages by same speaker)
  const getTranscriptDataForGCS = useCallback(() => {
    if (transcripts.length === 0) {
      return '';
    }

    const mergedTranscripts = [];
    let currentSpeaker = null;
    let currentTexts = [];

    transcripts.forEach((transcript, index) => {
      if (currentSpeaker === transcript.speaker) {
        // Same speaker, accumulate the text
        currentTexts.push(transcript.text);
      } else {
        // Different speaker, save the previous speaker's merged text
        if (currentSpeaker !== null) {
          mergedTranscripts.push({
            speaker: currentSpeaker,
            text: currentTexts.join(' ')
          });
        }
        // Start new speaker group
        currentSpeaker = transcript.speaker;
        currentTexts = [transcript.text];
      }

      // Handle the last transcript
      if (index === transcripts.length - 1) {
        mergedTranscripts.push({
          speaker: currentSpeaker,
          text: currentTexts.join(' ')
        });
      }
    });

    // Format the merged transcripts
    const exportText = mergedTranscripts
      .map(t => `${t.speaker}: ${t.text}`)
      .join('\n\n');

    return exportText;
  }, [transcripts]);

  // Export transcripts as text (downloads to local)
  const exportTranscripts = useCallback(() => {
    const exportText = getTranscriptData();
    
    if (!exportText) {
      alert('No transcripts to export');
      return;
    }

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('📥 Transcripts exported');
  }, [getTranscriptData]);

  // Expose getTranscriptData via ref
  useImperativeHandle(ref, () => ({
    getTranscriptData,
    getTranscriptDataForGCS,
    hasTranscripts: transcripts.length > 0
  }), [getTranscriptData, getTranscriptDataForGCS, transcripts.length]);

  // Convert interim transcripts Map to array for rendering
  const interimArray = Array.from(interimTranscripts.values());

  return (
    <div className="transcription-container">
      <div className="transcription-header">
        <h3>Live Transcription</h3>
        <div className="transcription-controls">
          <button 
            onClick={exportTranscripts} 
            className="transcription-btn export"
            disabled={transcripts.length === 0}
            title="Export transcripts as text file"
          >
            📥 Export
          </button>
        </div>
      </div>
      
      <div className="transcription-status">
        <span className={`status-indicator ${captionsActive ? 'active' : 'inactive'}`}>
          {captionsActive ? '🟢 Captions Active' : '⏳ Waiting for participants...'}
        </span>
        <span className="peer-count">
          {peers.length} participant{peers.length !== 1 ? 's' : ''} in call
        </span>
      </div>

      {peers.length < 2 && (
        <div className="transcription-warning">
          <p>⏳ Waiting for both participants to join. Captions will start automatically.</p>
        </div>
      )}
      
      <div className="transcription-feed">
        {transcripts.length === 0 && interimArray.length === 0 ? (
          <div className="no-transcripts">
            <p>No transcripts yet.</p>
            {!captionsActive ? (
              <p>Transcripts will start automatically when both participants join.</p>
            ) : (
              <p>Transcripts will appear when someone speaks.</p>
            )}
          </div>
        ) : (
          <>
            {/* Render final transcripts */}
            {transcripts.map((transcript) => (
              <div 
                key={transcript.id} 
                className={`transcript-item ${transcript.isLocal ? 'local' : 'remote'}`}
              >
                <div className="transcript-header">
                  <span className="speaker-name">
                    {transcript.isLocal && '👤 '}
                    {transcript.speaker}
                  </span>
                  <span className="timestamp">{transcript.timestamp}</span>
                </div>
                <div className="transcript-text">{transcript.text}</div>
              </div>
            ))}
            
            {/* Render interim transcripts */}
            {interimArray.map((interim) => (
              <div 
                key={`interim-${interim.peer_id}`} 
                className="transcript-item interim"
              >
                <div className="transcript-header">
                  <span className="speaker-name">
                    {interim.isLocal && '👤 '}
                    {interim.speaker}
                  </span>
                  <span className="interim-badge">Speaking...</span>
                </div>
                <div className="transcript-text interim-text">
                  {interim.text}
                  <span className="typing-indicator">...</span>
                </div>
              </div>
            ))}
          </>
        )}
        <div ref={transcriptEndRef} />
      </div>

      {/* Footer with helpful info */}
      <div className="transcription-footer">
        <small>
          {transcripts.length > 0 && (
            <>📊 {transcripts.length} transcript{transcripts.length !== 1 ? 's' : ''}</>
          )}
          {transcripts.length > 0 && interimArray.length > 0 && ' • '}
          {interimArray.length > 0 && (
            <>{interimArray.length} speaking</>
          )}
        </small>
      </div>
    </div>
  );
});

export default Transcription;
import { useHMSStore, selectPeers, useHMSActions, selectIsConnectedToRoom, selectRoomState, selectLocalPeer } from "@100mslive/react-sdk";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import Transcription from "./Transcription";
import VideoGrid from "./components/VideoGrid";
import CallControls from "./components/CallControls";
import VideoDebugger from "./components/VideoDebugger";
import { FaVideo, FaVideoSlash, FaMicrophone, FaMicrophoneSlash, FaPhoneSlash } from "react-icons/fa";
import { apiPost } from "./config/api";
import { MediaTrackCleanup } from "./utils/MediaTrackCleanup";
import "./styles/components/Conference.css";

function Conference({ currentSession, onCallEnd }) {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const peers = useHMSStore(selectPeers);
  const localPeer = useHMSStore(selectLocalPeer);
  const hmsActions = useHMSActions();
  const isConnected = useHMSStore(selectIsConnectedToRoom);
  const roomState = useHMSStore(selectRoomState);
  
  // Ref to track if we've already set default mute/video-off state
  const hasSetDefaultState = useRef(false);

  // Debug logging
  console.log('Conference - Current session:', currentSession);
  console.log('Conference - Peers:', peers);
  console.log('Conference - Session ID:', sessionId);
  console.log('Conference - Is connected to room:', isConnected);
  console.log('Conference - Room state:', roomState);

  // Monitor connection state changes
  useEffect(() => {
    console.log('HMS Connection state changed:', isConnected);
    if (isConnected) {
      console.log('Successfully connected to HMS room');
    } else {
      console.log('Disconnected from HMS room');
    }
  }, [isConnected]);
  // In Conference.jsx, add this effect
useEffect(() => {
  const handleUserInteraction = () => {
    // Resume any paused audio contexts
    const audioElements = document.querySelectorAll('audio');
    audioElements.forEach(audio => {
      audio.play().catch(e => console.log('Audio play attempt:', e.message));
    });
  };

  // Listen for any user interaction
  document.addEventListener('click', handleUserInteraction, { once: true });
  
  return () => {
    document.removeEventListener('click', handleUserInteraction);
  };
}, []);

  // Set default mute/video-off state when agent joins
  useEffect(() => {
    const setDefaultAgentState = async () => {
      // Only run once when connected and we haven't set the default state yet
      if (isConnected && localPeer && !hasSetDefaultState.current) {
        console.log('🎯 Setting default agent state: Mute OFF, Video OFF');
        
        try {
          // Add a small delay to ensure HMS SDK is fully ready
          await new Promise(resolve => setTimeout(resolve, 200));
          
          // Verify local peer is still available before proceeding
          if (!localPeer || !localPeer.id) {
            console.warn('⚠️ Local peer not available, skipping state setup');
            return;
          }
          
          // Set mic to muted (OFF) by default
          await hmsActions.setLocalAudioEnabled(false);
          console.log('🔇 Agent mic set to OFF by default');
          
          // Set video to OFF by default (agent will turn it on manually)
          await hmsActions.setLocalVideoEnabled(false);
          console.log('📹 Agent video set to OFF by default');
          
          // Mark that we've set the default state
          hasSetDefaultState.current = true;
          
        } catch (error) {
          console.error('❌ Error setting default agent state:', error);
          // Don't mark as set if there was an error, allow retry
        }
      }
    };

    setDefaultAgentState();
  }, [isConnected, localPeer, hmsActions]);

  // Monitor peers changes
  useEffect(() => {
    console.log('Peers updated:', peers.length, 'peers');
    peers.forEach((peer, index) => {
      console.log(`Peer ${index}:`, {
        id: peer.id,
        name: peer.name,
        isLocal: peer.isLocal,
        videoTrack: peer.videoTrack,
        audioTrack: peer.audioTrack,
        role: peer.role
      });
    });
  }, [peers]);

  // Display room code for debugging
  const roomCode = currentSession?.roomCode || currentSession?.session?.roomCode;
  
  // Ref to access Transcription component methods
  const transcriptionRef = useRef(null);

  const handleEndCall = async () => {
    const sessionIdToUse = sessionId || currentSession?.id || currentSession?.session?.id;
    
    try {
      // Upload transcription to GCS before ending call
      if (transcriptionRef.current && transcriptionRef.current.hasTranscripts) {
        try {
          console.log('📝 Uploading transcription to GCS...');
          // const transcriptData = transcriptionRef.current.getTranscriptData();
          const transcriptData = transcriptionRef.current.getTranscriptDataForGCS();

          
          if (transcriptData && transcriptData.trim().length > 0 && sessionIdToUse) {
            const uploadResponse = await apiPost('/api/sessions/upload-transcription', {
              sessionId: sessionIdToUse,
              transcriptionText: transcriptData
            });
            
            if (uploadResponse.ok) {
              const result = await uploadResponse.json();
              console.log('✅ Transcription uploaded successfully:', result.data?.gcsPath);
            } else {
              const errorData = await uploadResponse.json().catch(() => ({}));
              console.warn('⚠️ Transcription upload failed:', errorData.error || 'Unknown error');
              // Don't block call end if transcription upload fails
            }
          } else {
            console.log('ℹ️ No transcription data to upload or missing sessionId');
          }
        } catch (transcriptionError) {
          console.error('❌ Error uploading transcription:', transcriptionError);
          // Don't block call end if transcription upload fails
        }
      } else {
        console.log('ℹ️ No transcription available to upload');
      }
    } catch (error) {
      console.error('Error during transcription upload:', error);
      // Continue with call end even if transcription upload fails
    }

    try {
      // Clean up all local media tracks first
      console.log('🧹 Cleaning up local media tracks before ending call...');
      
      // Only cleanup if local peer is available
      if (localPeer && localPeer.id) {
        MediaTrackCleanup.stopAllLocalTracks(localPeer);
      } else {
        console.log('⚠️ Local peer not available for cleanup, proceeding with call end');
      }
      
      // End call in backend if we have session data
      if (sessionIdToUse) {
        await apiPost('/api/sessions/end-call', {
          sessionId: sessionIdToUse,
          reason: 'Agent ended call'
        });
      }
    } catch (error) {
      console.error('Error ending call session:', error);
    }

    // Leave HMS room
    try {
      await hmsActions.endRoom(false, "Call ended by host");
    } catch (error) {
      console.error('Error ending HMS room:', error);
    }
    
    // Clear all meeting-related storage
    sessionStorage.removeItem('currentSession');
    sessionStorage.removeItem('activeMeeting');
    sessionStorage.removeItem(`agentToken_${sessionId}`);
    
    console.log('🧹 Meeting state cleared, navigating to queue');
    
    // Navigate back to queue
    navigate('/queue');
  };

  return (
    <div className="conference-main-container glass-panel">
      {/* Left Interface - Video + Controls (70% width) */}
      <div className="conference-left-panel">
        {/* Video Interface */}
        <div className="video-container glass-panel--secondary">
          <VideoGrid />
        </div>
        
        {/* Controller Interface */}
        <div className="conference-controls glass-panel--light">
          <CallControls onEndCall={handleEndCall} />
        </div>
      </div>
      
      {/* Right Interface - Transcription (35% width) */}
      <div className="conference-right-panel glass-panel--secondary">
        <Transcription 
          ref={transcriptionRef}
          sessionId={sessionId || currentSession?.id} 
        />
      </div>
      
      {/* Video Debugger - Only show in development */}
      {/* {process.env.NODE_ENV === 'development' && <VideoDebugger />} */}
    </div>
  );
}

export default Conference;
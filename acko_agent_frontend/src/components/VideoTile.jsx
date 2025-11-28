import React, { useRef, useEffect } from "react";
import { 
  useVideo, 
  useHMSStore, 
  selectIsLocalAudioEnabled, 
  selectIsLocalVideoEnabled,
  selectVideoTrackByID,
  selectAudioTrackByID 
} from "@100mslive/react-sdk";
import { FaVideoSlash, FaMicrophone, FaMicrophoneSlash, FaVideo } from "react-icons/fa";

const VideoTile = ({ peer, showClientNotJoinedMessage = false }) => {
  const videoRef = useRef(null);
  
  // Get the actual track objects from HMS store using the track IDs
  const videoTrack = useHMSStore(selectVideoTrackByID(peer?.videoTrack));
  const audioTrack = useHMSStore(selectAudioTrackByID(peer?.audioTrack));
  
  const { videoRef: hmsVideoRef } = useVideo({ trackId: videoTrack?.id });

  // Get local audio/video state for the local peer
  const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
  const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);

  // Determine audio and video status
  // For local peer: use HMS store selectors
  // For remote peer: check the actual track enabled state
  const isAudioEnabled = peer ? (peer.isLocal ? isLocalAudioEnabled : (audioTrack?.enabled ?? false)) : false;
  const isVideoEnabled = peer ? (peer.isLocal ? isLocalVideoEnabled : (videoTrack?.enabled ?? false)) : false;

  // Debug logging
  useEffect(() => {
    console.log(`🔍 VideoTile Debug - ${peer?.name || 'Unknown'}:`, {
      hasPeer: !!peer,
      peerVideoTrackId: peer?.videoTrack,
      peerAudioTrackId: peer?.audioTrack,
      videoTrackObject: videoTrack,
      audioTrackObject: audioTrack,
      videoTrackId: videoTrack?.id,
      audioTrackId: audioTrack?.id,
      videoTrackEnabled: videoTrack?.enabled,
      audioTrackEnabled: audioTrack?.enabled,
      isLocal: peer?.isLocal,
      isLocalVideoEnabled,
      isLocalAudioEnabled,
      finalVideoStatus: isVideoEnabled,
      finalAudioStatus: isAudioEnabled,
      hmsVideoRefExists: !!hmsVideoRef,
      videoRefExists: !!videoRef.current
    });
  }, [peer, videoTrack, audioTrack, isLocalVideoEnabled, isLocalAudioEnabled, isVideoEnabled, isAudioEnabled, hmsVideoRef]);

  useEffect(() => {
    let isMounted = true;
    
    if (videoRef.current && hmsVideoRef && videoTrack?.id) {
      console.log(`🎥 Attaching video for ${peer?.name}`, {
        trackId: videoTrack.id,
        isLocal: peer?.isLocal,
        isEnabled: videoTrack.enabled
      });
      
      try {
        // Attach the video track
        hmsVideoRef(videoRef.current);
        
        // Set video element properties
        if (videoRef.current) {
          videoRef.current.muted = peer?.isLocal || false;
          videoRef.current.playsInline = true;
          videoRef.current.autoplay = true;
          
          // Try to play with a small delay to avoid race conditions
          const playVideo = async () => {
            if (!isMounted || !videoRef.current) return;
            
            // Small delay to ensure element is properly attached
            await new Promise(resolve => setTimeout(resolve, 100));
            
            if (!isMounted || !videoRef.current) return;
            
            try {
              await videoRef.current.play();
              console.log(`✅ Video playing for ${peer?.name}`);
            } catch (error) {
              // Only log non-abort errors
              if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
                console.warn(`⚠️ Video play failed for ${peer?.name}:`, error.message);
              }
            }
          };
          
          playVideo();
        }
      } catch (error) {
        console.error(`❌ Error attaching video for ${peer?.name}:`, error);
      }
    } else {
      console.log(`⚠️ Cannot attach video for ${peer?.name}:`, {
        hasVideoRef: !!videoRef.current,
        hasHmsVideoRef: !!hmsVideoRef,
        hasTrackId: !!videoTrack?.id
      });
    }
    
    return () => {
      isMounted = false;
      // Don't call pause() in cleanup - it interrupts play attempts
      // HMS SDK will handle cleanup when needed
    };
  }, [videoTrack?.id, videoTrack?.enabled, hmsVideoRef, peer?.isLocal, peer?.name]);
  
  // FIXED: Always show video element if track exists, hide with CSS instead of unmounting
  // This prevents "media was removed from document" errors
  const shouldShowVideo = peer && videoTrack && videoTrack.id;

  // Check if this is a client who hasn't joined yet
  const isClientNotJoined = showClientNotJoinedMessage && !peer;

  return (
    <div className="conference-video-container relative">
      {/* Main video content */}
      {isClientNotJoined ? (
        // Client has not joined yet message
        <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-800">
          <div className="w-20 h-20 mb-4 bg-gray-600 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </div>
          <p className="text-lg font-semibold text-gray-300 mb-2">Client has not joined yet</p>
          <p className="text-sm text-gray-500 text-center px-4">
            Waiting for the client to join the meeting...
          </p>
        </div>
      ) : (
        <>
          {/* Always render video element if track exists to prevent unmounting */}
          {shouldShowVideo && (
            <video
              key={`video-${videoTrack.id}`}
              ref={videoRef}
              autoPlay
              muted={peer?.isLocal || false}
              playsInline
              className={`w-full h-full object-cover ${!isVideoEnabled ? 'hidden' : ''}`}
            />
          )}
          
          {/* Show placeholder when video is disabled */}
          {(!shouldShowVideo || !isVideoEnabled) && (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-800">
              <div className="w-20 h-20 mb-4 bg-gray-600 rounded-full flex items-center justify-center">
                <FaVideoSlash className="w-10 h-10 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-300">
                {peer?.isLocal ? "Your camera is off" : "Camera off"}
              </p>
            </div>
          )}
        </>
      )}

      {/* Status Icons - Mic and Video */}
      {!isClientNotJoined && (
        <div className="absolute top-2 right-2 flex gap-2 status-icons">
          {/* Mic Status Icon */}
          <div className={`flex items-center justify-center w-8 h-8 rounded-full status-icon ${
            isAudioEnabled 
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}>
            {isAudioEnabled ? (
              <FaMicrophone className="w-4 h-4" />
            ) : (
              <FaMicrophoneSlash className="w-4 h-4" />
            )}
          </div>

          {/* Video Status Icon */}
          <div className={`flex items-center justify-center w-8 h-8 rounded-full status-icon ${
            isVideoEnabled 
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}>
            {isVideoEnabled ? (
              <FaVideo className="w-4 h-4" />
            ) : (
              <FaVideoSlash className="w-4 h-4" />
            )}
          </div>
        </div>
      )}

      {/* Name tag */}
      {!isClientNotJoined && (
        <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-sm px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="font-medium">
              {peer?.isLocal ? `${peer.name} (You)` : peer?.name || "Guest"}
            </span>
            {/* Status text */}
            <span className="text-xs text-gray-300">
              {!isAudioEnabled && !isVideoEnabled ? 'Muted & Camera off' :
               !isAudioEnabled ? 'Muted' :
               !isVideoEnabled ? 'Camera off' : 'Live'}
            </span>
          </div>
        </div>
      )}

      {/* Role Badge */}
      {!isClientNotJoined && peer?.role && (
        <div className="absolute top-2 left-2 text-xs font-medium text-white bg-blue-600 px-2 py-1 rounded-md">
          {peer.role === "agent" || peer.role === "host" ? "Agent" : "Customer"}
        </div>
      )}
    </div>
  );
};

export default VideoTile;
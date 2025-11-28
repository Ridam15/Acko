import React from "react";
import { useHMSStore, selectPeers } from "@100mslive/react-sdk";
import VideoTile from "./VideoTile";

const VideoGrid = ({ className = "" }) => {
  const peers = useHMSStore(selectPeers);

  // Debug logging
  console.log('VideoGrid - All peers:', peers);
  console.log('VideoGrid - Peers count:', peers.length);
  
  // FIXED: Identify agent and client peers correctly
  // The local peer is the agent (since agent logs in first)
  const agentPeer = peers.find(peer => peer.isLocal);
  
  // The remote peer is the client (anyone who is not local)
  const clientPeer = peers.find(peer => !peer.isLocal);

  console.log('VideoGrid - Agent peer (local):', agentPeer);
  console.log('VideoGrid - Client peer (remote):', clientPeer);
  
  // Additional debugging for peer details
  peers.forEach((peer, index) => {
    console.log(`Peer ${index} (${peer.name}):`, {
      id: peer.id,
      name: peer.name,
      role: peer.role,
      isLocal: peer.isLocal,
      videoTrackId: peer.videoTrack,
      audioTrackId: peer.audioTrack,
      hasVideo: !!peer.videoTrack,
      hasAudio: !!peer.audioTrack
    });
  });

  return (
    <div className={`conference-video-grid ${className}`}>
      {/* Agent Video Tile (Local Peer) */}
      <div className="conference-video-tile">
        {agentPeer ? (
          <VideoTile peer={agentPeer} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-800">
            <div className="w-20 h-20 mb-4 bg-gray-600 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </div>
            <p className="text-lg font-semibold text-gray-300 mb-2">Agent</p>
            <p className="text-sm text-gray-500">Waiting for agent to join...</p>
          </div>
        )}
      </div>

      {/* Client Video Tile (Remote Peer) */}
      <div className="conference-video-tile">
        {clientPeer ? (
          <VideoTile peer={clientPeer} />
        ) : (
          <VideoTile 
            peer={null} 
            showClientNotJoinedMessage={true} 
          />
        )}
      </div>
    </div>
  );
};

export default VideoGrid;
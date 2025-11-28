import React, { useState, useEffect } from 'react';
import { useHMSStore, selectPeers, selectLocalPeer, selectIsLocalAudioEnabled, selectIsLocalVideoEnabled, selectRoomState } from '@100mslive/react-sdk';

/**
 * VideoDebugger Component
 * 
 * This component provides comprehensive debugging information for video tracks,
 * peer states, and HMS connection status. It helps troubleshoot video visibility issues.
 */
const VideoDebugger = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [debugInfo, setDebugInfo] = useState({});

  const peers = useHMSStore(selectPeers);
  const localPeer = useHMSStore(selectLocalPeer);
  const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
  const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);
  const roomState = useHMSStore(selectRoomState);

  useEffect(() => {
    if (isVisible) {
      const updateDebugInfo = () => {
        const agentPeer = peers.find(peer => peer.role === "agent" || peer.role === "host" || peer.isLocal);
        const clientPeer = peers.find(peer => peer.role !== "agent" && peer.role !== "host" && !peer.isLocal);

        setDebugInfo({
          timestamp: new Date().toLocaleTimeString(),
          roomState: roomState,
          peersCount: peers.length,
          localPeer: localPeer ? {
            id: localPeer.id,
            name: localPeer.name,
            role: localPeer.role,
            isLocal: localPeer.isLocal,
            hasVideoTrack: !!localPeer.videoTrack,
            hasAudioTrack: !!localPeer.audioTrack,
            videoTrackId: localPeer.videoTrack?.id,
            audioTrackId: localPeer.audioTrack?.id,
            videoTrackState: localPeer.videoTrack?.enabled,
            audioTrackState: localPeer.audioTrack?.enabled,
          } : null,
          agentPeer: agentPeer ? {
            id: agentPeer.id,
            name: agentPeer.name,
            role: agentPeer.role,
            isLocal: agentPeer.isLocal,
            hasVideoTrack: !!agentPeer.videoTrack,
            hasAudioTrack: !!agentPeer.audioTrack,
            videoTrackId: agentPeer.videoTrack?.id,
            audioTrackId: agentPeer.audioTrack?.id,
            videoTrackState: agentPeer.videoTrack?.enabled,
            audioTrackState: agentPeer.audioTrack?.enabled,
          } : null,
          clientPeer: clientPeer ? {
            id: clientPeer.id,
            name: clientPeer.name,
            role: clientPeer.role,
            isLocal: clientPeer.isLocal,
            hasVideoTrack: !!clientPeer.videoTrack,
            hasAudioTrack: !!clientPeer.audioTrack,
            videoTrackId: clientPeer.videoTrack?.id,
            audioTrackId: clientPeer.audioTrack?.id,
            videoTrackState: clientPeer.videoTrack?.enabled,
            audioTrackState: clientPeer.audioTrack?.enabled,
          } : null,
          localAudioEnabled: isLocalAudioEnabled,
          localVideoEnabled: isLocalVideoEnabled,
          allPeers: peers.map(peer => ({
            id: peer.id,
            name: peer.name,
            role: peer.role,
            isLocal: peer.isLocal,
            hasVideoTrack: !!peer.videoTrack,
            hasAudioTrack: !!peer.audioTrack,
            videoTrackId: peer.videoTrack?.id,
            audioTrackId: peer.audioTrack?.id,
            videoTrackState: peer.videoTrack?.enabled,
            audioTrackState: peer.audioTrack?.enabled,
          }))
        });
      };

      updateDebugInfo();
      const interval = setInterval(updateDebugInfo, 2000);
      return () => clearInterval(interval);
    }
  }, [isVisible, peers, localPeer, isLocalAudioEnabled, isLocalVideoEnabled, roomState]);

  const handleLogDebugInfo = () => {
    console.log('=== VIDEO DEBUG INFO ===');
    console.log('Timestamp:', debugInfo.timestamp);
    console.log('Room State:', debugInfo.roomState);
    console.log('Peers Count:', debugInfo.peersCount);
    console.log('Local Peer:', debugInfo.localPeer);
    console.log('Agent Peer:', debugInfo.agentPeer);
    console.log('Client Peer:', debugInfo.clientPeer);
    console.log('Local Audio Enabled:', debugInfo.localAudioEnabled);
    console.log('Local Video Enabled:', debugInfo.localVideoEnabled);
    console.log('All Peers:', debugInfo.allPeers);
    console.log('========================');
  };

  const handleClearStorage = () => {
    sessionStorage.clear();
    localStorage.removeItem('agentSession');
    console.log('🧹 All storage cleared!');
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-20 right-4 bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-full shadow-lg z-50"
        title="Open Video Debugger"
      >
        🎥 Debug
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 bg-white border border-gray-300 rounded-lg shadow-lg p-4 max-w-lg z-50 max-h-96 overflow-y-auto">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold text-gray-800">Video Debugger</h3>
        <div className="flex gap-2">
          <button
            onClick={handleLogDebugInfo}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
          >
            Log
          </button>
          <button
            onClick={handleClearStorage}
            className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
          >
            Clear
          </button>
          <button
            onClick={() => setIsVisible(false)}
            className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <strong>Last Updated:</strong> {debugInfo.timestamp}
        </div>
        
        <div>
          <strong>Room State:</strong> 
          <span className={`ml-2 px-2 py-1 rounded text-xs ${
            debugInfo.roomState === 'Connected' ? 'bg-green-100 text-green-800' :
            debugInfo.roomState === 'Connecting' ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            {debugInfo.roomState}
          </span>
        </div>

        <div>
          <strong>Peers Count:</strong> {debugInfo.peersCount}
        </div>

        <div>
          <strong>Local Audio:</strong> 
          <span className={`ml-2 px-2 py-1 rounded text-xs ${
            debugInfo.localAudioEnabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {debugInfo.localAudioEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div>
          <strong>Local Video:</strong> 
          <span className={`ml-2 px-2 py-1 rounded text-xs ${
            debugInfo.localVideoEnabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {debugInfo.localVideoEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        {debugInfo.localPeer && (
          <div className="border-t pt-2">
            <strong>Local Peer:</strong>
            <div className="ml-2 text-xs">
              <div>Name: {debugInfo.localPeer.name}</div>
              <div>Role: {debugInfo.localPeer.role}</div>
              <div>Video Track: {debugInfo.localPeer.hasVideoTrack ? '✅' : '❌'}</div>
              <div>Audio Track: {debugInfo.localPeer.hasAudioTrack ? '✅' : '❌'}</div>
              {debugInfo.localPeer.videoTrackId && (
                <div>Video ID: {debugInfo.localPeer.videoTrackId}</div>
              )}
              {debugInfo.localPeer.audioTrackId && (
                <div>Audio ID: {debugInfo.localPeer.audioTrackId}</div>
              )}
            </div>
          </div>
        )}

        {debugInfo.agentPeer && (
          <div className="border-t pt-2">
            <strong>Agent Peer:</strong>
            <div className="ml-2 text-xs">
              <div>Name: {debugInfo.agentPeer.name}</div>
              <div>Role: {debugInfo.agentPeer.role}</div>
              <div>Video Track: {debugInfo.agentPeer.hasVideoTrack ? '✅' : '❌'}</div>
              <div>Audio Track: {debugInfo.agentPeer.hasAudioTrack ? '✅' : '❌'}</div>
              {debugInfo.agentPeer.videoTrackId && (
                <div>Video ID: {debugInfo.agentPeer.videoTrackId}</div>
              )}
            </div>
          </div>
        )}

        {debugInfo.clientPeer && (
          <div className="border-t pt-2">
            <strong>Client Peer:</strong>
            <div className="ml-2 text-xs">
              <div>Name: {debugInfo.clientPeer.name}</div>
              <div>Role: {debugInfo.clientPeer.role}</div>
              <div>Video Track: {debugInfo.clientPeer.hasVideoTrack ? '✅' : '❌'}</div>
              <div>Audio Track: {debugInfo.clientPeer.hasAudioTrack ? '✅' : '❌'}</div>
              {debugInfo.clientPeer.videoTrackId && (
                <div>Video ID: {debugInfo.clientPeer.videoTrackId}</div>
              )}
            </div>
          </div>
        )}

        {debugInfo.allPeers && debugInfo.allPeers.length > 0 && (
          <div className="border-t pt-2">
            <strong>All Peers ({debugInfo.allPeers.length}):</strong>
            <div className="ml-2 text-xs space-y-1">
              {debugInfo.allPeers.map((peer, index) => (
                <div key={index} className="bg-gray-50 p-2 rounded">
                  <div><strong>{peer.name}</strong> ({peer.role})</div>
                  <div>Local: {peer.isLocal ? 'Yes' : 'No'}</div>
                  <div>Video: {peer.hasVideoTrack ? '✅' : '❌'}</div>
                  <div>Audio: {peer.hasAudioTrack ? '✅' : '❌'}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoDebugger;

import { useHMSStore, selectIsConnectedToRoom, selectPeers, selectRoomState, selectLocalPeer } from "@100mslive/react-sdk";

function HMSDebug() {
  const isConnected = useHMSStore(selectIsConnectedToRoom);
  const peers = useHMSStore(selectPeers);
  const roomState = useHMSStore(selectRoomState);
  const localPeer = useHMSStore(selectLocalPeer);

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      right: '10px',
      background: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '10px',
      borderRadius: '5px',
      fontSize: '12px',
      zIndex: 9999,
      maxWidth: '300px'
    }}>
      <h4>HMS Debug Info</h4>
      <div><strong>Connected:</strong> {isConnected ? 'Yes' : 'No'}</div>
      <div><strong>Peers:</strong> {peers.length}</div>
      <div><strong>Local Peer:</strong> {localPeer ? localPeer.name : 'None'}</div>
      <div><strong>Room State:</strong> {roomState ? roomState.name : 'Unknown'}</div>
      <div><strong>Peers List:</strong></div>
      {peers.map((peer, index) => (
        <div key={peer.id} style={{ marginLeft: '10px', fontSize: '10px' }}>
          {index + 1}. {peer.name} ({peer.isLocal ? 'Local' : 'Remote'}) - Video: {peer.videoTrack ? 'Yes' : 'No'} - Audio: {peer.audioTrack ? 'Yes' : 'No'}
        </div>
      ))}
    </div>
  );
}

export default HMSDebug;

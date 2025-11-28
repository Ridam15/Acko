import { useVideo } from "@100mslive/react-sdk";

function Peer({ peer }) {
  const { videoRef } = useVideo({
    trackId: peer.videoTrack
  });

  // Debug logging
  console.log('Peer component - Peer data:', peer);
  console.log('Peer component - Video track ID:', peer.videoTrack);
  console.log('Peer component - Is local:', peer.isLocal);

  return (
    <div className="peer-container">
      <video
        ref={videoRef}
        autoPlay
        muted={false} // Only mute local peer if needed
        playsInline
      />
      <div className="peer-name">
        {peer.name} {peer.isLocal ? "(You)" : ""}
      </div>
    </div>
  );
}

export default Peer; 
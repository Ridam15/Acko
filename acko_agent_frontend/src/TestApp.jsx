import React from 'react';
import { HMSRoomProvider } from '@100mslive/react-sdk';
import MuteButton from './components/MuteButton';
import VideoToggleButton from './components/VideoToggleButton';
import VirtualBackground from './components/VirtualBackground';
import CallControls from './components/CallControls';
import VideoGrid from './components/VideoGrid';

// Mock HMS context for testing
const mockHMSActions = {
  setLocalAudioEnabled: async (enabled) => {
    console.log(`Mock: Audio ${enabled ? 'enabled' : 'disabled'}`);
    return Promise.resolve();
  },
  setLocalVideoEnabled: async (enabled) => {
    console.log(`Mock: Video ${enabled ? 'enabled' : 'disabled'}`);
    return Promise.resolve();
  },
  setVirtualBackground: async (config) => {
    console.log('Mock: Virtual background applied:', config);
    return Promise.resolve();
  }
};

const mockHMSStore = {
  selectIsLocalAudioEnabled: () => true,
  selectIsLocalVideoEnabled: () => true,
  selectPeers: () => [
    {
      id: 'agent-1',
      name: 'Agent',
      role: 'host',
      isLocal: true,
      videoTrack: 'video-track-1',
      audioTrack: 'audio-track-1'
    },
    {
      id: 'customer-1',
      name: 'Customer',
      role: 'guest',
      isLocal: false,
      videoTrack: 'video-track-2',
      audioTrack: 'audio-track-2'
    }
  ]
};

// Mock HMS hooks
jest.mock('@100mslive/react-sdk', () => ({
  ...jest.requireActual('@100mslive/react-sdk'),
  useHMSStore: (selector) => {
    if (selector === mockHMSStore.selectIsLocalAudioEnabled) return true;
    if (selector === mockHMSStore.selectIsLocalVideoEnabled) return true;
    if (selector === mockHMSStore.selectPeers) return mockHMSStore.selectPeers();
    return null;
  },
  useHMSActions: () => mockHMSActions,
  useVideo: () => ({ videoRef: React.createRef() })
}));

const TestApp = () => {
  const handleEndCall = () => {
    console.log('Mock: End call triggered');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">
          🎥 Video Call Controls Test
        </h1>
        
        {/* Individual Controls */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Individual Controls</h2>
          <div className="flex items-center justify-center space-x-4">
            <MuteButton />
            <VideoToggleButton />
            <VirtualBackground />
          </div>
        </div>
        
        {/* Combined Controls */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Combined Controls</h2>
          <CallControls onEndCall={handleEndCall} />
        </div>
        
        {/* Video Grid */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Video Layout</h2>
          <VideoGrid 
            layout="side-by-side"
            agentTileSize={{ width: 300, height: 200 }}
            clientTileSize={{ width: 300, height: 200 }}
          />
        </div>
        
        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-800 mb-2">
            🧪 Test Instructions
          </h3>
          <ul className="text-blue-700 space-y-2">
            <li>• Click the mute button to test audio toggle</li>
            <li>• Click the video button to test video toggle</li>
            <li>• Click the virtual background button to test background options</li>
            <li>• Click the end call button to test call termination</li>
            <li>• Check console for mock function calls</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TestApp;

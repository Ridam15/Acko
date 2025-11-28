import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useHMSStore, selectIsLocalVideoEnabled, useHMSActions } from '@100mslive/react-sdk';
import { FaVideo, FaVideoSlash } from 'react-icons/fa';

const VideoToggleButton = ({ className = '' }) => {
  const isVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);
  const hmsActions = useHMSActions();
  const [isLoading, setIsLoading] = useState(false);

  const toggleVideo = async () => {
    if (isLoading) return;
    setIsLoading(true);
    
    try {
      await hmsActions.setLocalVideoEnabled(!isVideoEnabled);
      console.log(`📹 Video ${!isVideoEnabled ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error('Error toggling video:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleVideo}
      disabled={isLoading}
      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none shadow-md hover:shadow-lg ${
        isVideoEnabled ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
      } ${className}`}
      title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
    >
      {isVideoEnabled ? (
        <FaVideo size={28} className="text-white" />
      ) : (
        <FaVideoSlash size={28} className="text-white" />
      )}
    </motion.button>
  );
};

export default VideoToggleButton;
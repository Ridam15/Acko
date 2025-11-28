import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useHMSStore, selectIsLocalAudioEnabled, useHMSActions } from '@100mslive/react-sdk';
import { FaMicrophone, FaMicrophoneSlash } from 'react-icons/fa';

const MuteButton = ({ className = '' }) => {
  const isAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
  const hmsActions = useHMSActions();
  const [isLoading, setIsLoading] = useState(false);

  const toggleAudio = async () => {
    if (isLoading) return;
    setIsLoading(true);
    
    try {
      await hmsActions.setLocalAudioEnabled(!isAudioEnabled);
      console.log(`🔊 Audio ${!isAudioEnabled ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error('Error toggling audio:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleAudio}
      disabled={isLoading}
      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none shadow-md hover:shadow-lg ${
        isAudioEnabled ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
      } ${className}`}
      title={isAudioEnabled ? 'Mute' : 'Unmute'}
    >
      {isAudioEnabled ? (
        <FaMicrophone size={28} className="text-white" />
      ) : (
        <FaMicrophoneSlash size={28} className="text-white" />
      )}
    </motion.button>
  );
};

export default MuteButton;
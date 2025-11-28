import React from 'react';
import { motion } from 'framer-motion';
import MuteButton from './MuteButton';
import VideoToggleButton from './VideoToggleButton';
import { MdCallEnd } from 'react-icons/md';

const CallControls = ({ onEndCall, className = '' }) => {
  const controlsVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, staggerChildren: 0.1 } },
  };

  const controlItemVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.2 } },
  };

  return (
    <motion.div
      variants={controlsVariants}
      initial="hidden"
      animate="visible"
      className={`call-controls-container flex items-center justify-center gap-6 ${className}`}
    >
      <motion.div variants={controlItemVariants} className="control-button-wrapper">
        <MuteButton />
      </motion.div>

      <motion.div variants={controlItemVariants} className="control-button-wrapper">
        <VideoToggleButton />
      </motion.div>

      <motion.div variants={controlItemVariants} className="control-button-wrapper">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onEndCall}
          className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-300"
          aria-label="End Call"
          title="End Call"
        >
          <MdCallEnd size={30} />
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

export default CallControls;

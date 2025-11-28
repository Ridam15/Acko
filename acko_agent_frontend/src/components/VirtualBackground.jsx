import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHMSActions } from '@100mslive/react-sdk';

const VirtualBackground = ({ className = '' }) => {
  const hmsActions = useHMSActions();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState('none');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const backgroundOptions = [
    { id: 'none', name: 'None', icon: '🚫' },
    { id: 'blur', name: 'Blur', icon: '🌫️' },
    { id: 'office', name: 'Office', icon: '🏢' },
    { id: 'nature', name: 'Nature', icon: '🌲' },
    { id: 'custom', name: 'Custom', icon: '📁' }
  ];

  const applyBackground = async (backgroundType, customImage = null) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Note: Virtual background functionality may not be available in current 100ms SDK version
      // This is a placeholder implementation for future compatibility
      
      if (backgroundType === 'none') {
        // Remove virtual background - placeholder implementation
        console.log('Mock: Virtual background removed');
        // await hmsActions.setVirtualBackground({ backgroundType: 'none' });
      } else if (backgroundType === 'blur') {
        // Apply blur background - placeholder implementation
        console.log('Mock: Blur background applied');
        // await hmsActions.setVirtualBackground({ backgroundType: 'blur', blurValue: 10 });
      } else if (backgroundType === 'office') {
        // Apply office background - placeholder implementation
        console.log('Mock: Office background applied');
        // await hmsActions.setVirtualBackground({ backgroundType: 'image', backgroundImageUrl: '/backgrounds/office.jpg' });
      } else if (backgroundType === 'nature') {
        // Apply nature background - placeholder implementation
        console.log('Mock: Nature background applied');
        // await hmsActions.setVirtualBackground({ backgroundType: 'image', backgroundImageUrl: '/backgrounds/nature.jpg' });
      } else if (backgroundType === 'custom' && customImage) {
        // Apply custom background - placeholder implementation
        const imageUrl = URL.createObjectURL(customImage);
        console.log('Mock: Custom background applied:', imageUrl);
        // await hmsActions.setVirtualBackground({ backgroundType: 'image', backgroundImageUrl: imageUrl });
      }
      
      setSelectedBackground(backgroundType);
      console.log(`Applied background: ${backgroundType}`);
      
      // Show info message about placeholder implementation
      if (backgroundType !== 'none') {
        setError('Virtual background is a placeholder feature. Actual implementation depends on 100ms SDK version.');
      }
    } catch (err) {
      console.error('Error applying virtual background:', err);
      setError(err.message || 'Failed to apply background');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        applyBackground('custom', file);
      } else {
        setError('Please select a valid image file');
      }
    }
  };

  const dropdownVariants = {
    hidden: { 
      opacity: 0, 
      scale: 0.95,
      y: -10
    },
    visible: { 
      opacity: 1, 
      scale: 1,
      y: 0,
      transition: {
        duration: 0.2,
        ease: "easeOut"
      }
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      y: -10,
      transition: {
        duration: 0.15
      }
    }
  };

  const buttonVariants = {
    hover: { 
      scale: 1.05,
      boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
    },
    tap: { 
      scale: 0.95 
    }
  };

  const getButtonClasses = () => {
    const baseClasses = 'relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 shadow-lg';
    
    if (isLoading) {
      return `${baseClasses} bg-gray-400 focus:ring-gray-400`;
    }
    
    return `${baseClasses} bg-blue-500 hover:bg-blue-600 focus:ring-blue-500 hover:shadow-xl`;
  };

  const getButtonStyle = () => {
    if (isLoading) {
      return { backgroundColor: '#9ca3af' };
    }
    
    return { backgroundColor: '#3b82f6' };
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main button */}
      <motion.button
        variants={buttonVariants}
        whileHover="hover"
        whileTap="tap"
        className={getButtonClasses()}
        style={getButtonStyle()}
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        aria-label="Virtual Background"
        title="Virtual Background"
      >
        <motion.div
          animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 1, repeat: isLoading ? Infinity : 0 }}
          className="w-8 h-8 text-white"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
        </motion.div>
        
        {/* Loading overlay */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 rounded-full bg-white bg-opacity-20"
          />
        )}
      </motion.button>
      
      {/* Dropdown menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50"
          >
            <div className="px-3 py-2 border-b border-gray-100">
              <h3 className="text-sm font-medium text-gray-900">Virtual Background</h3>
              <p className="text-xs text-gray-500 mt-1">Placeholder feature - depends on 100ms SDK version</p>
            </div>
            
            {backgroundOptions.map((option) => (
              <motion.button
                key={option.id}
                whileHover={{ backgroundColor: '#f3f4f6' }}
                className={`w-full px-3 py-2 text-left text-sm flex items-center space-x-3 hover:bg-gray-50 ${
                  selectedBackground === option.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                }`}
                onClick={() => {
                  if (option.id === 'custom') {
                    fileInputRef.current?.click();
                  } else {
                    applyBackground(option.id);
                    setIsOpen(false);
                  }
                }}
              >
                <span className="text-lg">{option.icon}</span>
                <span>{option.name}</span>
                {selectedBackground === option.id && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="ml-auto text-blue-500"
                  >
                    ✓
                  </motion.span>
                )}
              </motion.button>
            ))}
            
            {/* Custom file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomImageUpload}
              className="hidden"
            />
            
            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="px-3 py-2 text-xs text-red-500 border-t border-gray-100"
              >
                {error}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Click outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default VirtualBackground;

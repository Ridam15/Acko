// Media Track Cleanup Utility
// This utility ensures proper cleanup of media tracks to release device access

export const MediaTrackCleanup = {
  /**
   * Stop and release an audio track completely
   * @param {HMSAudioTrack} audioTrack - The HMS audio track to stop
   */
  stopAudioTrack: (audioTrack) => {
    try {
      if (!audioTrack) {
        console.log('🔇 No audio track to stop');
        return;
      }

      console.log('🔇 Stopping audio track...');
      
      // Get the underlying MediaStreamTrack
      if (audioTrack.getMediaStreamTrack) {
        const mediaStreamTrack = audioTrack.getMediaStreamTrack();
        if (mediaStreamTrack) {
          // Stop the track to release device access
          mediaStreamTrack.stop();
          console.log('🎤 Audio track stopped and device released');
        }
      }

      // Additional cleanup if available
      if (audioTrack.stop) {
        audioTrack.stop();
      }
    } catch (error) {
      console.error('❌ Error stopping audio track:', error);
    }
  },

  /**
   * Stop and release a video track completely
   * @param {HMSVideoTrack} videoTrack - The HMS video track to stop
   */
  stopVideoTrack: (videoTrack) => {
    try {
      if (!videoTrack) {
        console.log('📹 No video track to stop');
        return;
      }

      console.log('📹 Stopping video track...');
      
      // Get the underlying MediaStreamTrack
      if (videoTrack.getMediaStreamTrack) {
        const mediaStreamTrack = videoTrack.getMediaStreamTrack();
        if (mediaStreamTrack) {
          // Stop the track to release device access
          mediaStreamTrack.stop();
          console.log('📷 Video track stopped and device released');
        }
      }

      // Additional cleanup if available
      if (videoTrack.stop) {
        videoTrack.stop();
      }
    } catch (error) {
      console.error('❌ Error stopping video track:', error);
    }
  },

  /**
   * Stop all tracks for a peer
   * @param {HMSPeer} peer - The HMS peer whose tracks to stop
   */
  stopAllTracksForPeer: (peer) => {
    try {
      if (!peer) {
        console.log('👤 No peer to cleanup');
        return;
      }

      console.log(`🧹 Cleaning up tracks for peer: ${peer.name || peer.id}`);

      // Stop audio track
      if (peer.audioTrack) {
        MediaTrackCleanup.stopAudioTrack(peer.audioTrack);
      }

      // Stop video track
      if (peer.videoTrack) {
        MediaTrackCleanup.stopVideoTrack(peer.videoTrack);
      }

      console.log('✅ All tracks cleaned up for peer');
    } catch (error) {
      console.error('❌ Error cleaning up peer tracks:', error);
    }
  },

  /**
   * Stop all local tracks (for current user)
   * @param {HMSPeer} localPeer - The local HMS peer
   */
  stopAllLocalTracks: (localPeer) => {
    try {
      if (!localPeer) {
        console.log('👤 No local peer to cleanup');
        return;
      }

      console.log('🧹 Cleaning up all local tracks...');

      // Stop local audio track
      if (localPeer.audioTrack) {
        MediaTrackCleanup.stopAudioTrack(localPeer.audioTrack);
      }

      // Stop local video track
      if (localPeer.videoTrack) {
        MediaTrackCleanup.stopVideoTrack(localPeer.videoTrack);
      }

      console.log('✅ All local tracks cleaned up');
    } catch (error) {
      console.error('❌ Error cleaning up local tracks:', error);
    }
  },

  /**
   * Check if a track is active (not stopped)
   * @param {MediaStreamTrack} track - The track to check
   * @returns {boolean} - True if track is active
   */
  isTrackActive: (track) => {
    try {
      if (!track) return false;
      return track.readyState === 'live';
    } catch (error) {
      console.error('❌ Error checking track state:', error);
      return false;
    }
  },

  /**
   * Get track state information for debugging
   * @param {MediaStreamTrack} track - The track to inspect
   * @returns {object} - Track state information
   */
  getTrackState: (track) => {
    try {
      if (!track) {
        return { exists: false };
      }

      return {
        exists: true,
        id: track.id,
        kind: track.kind,
        label: track.label,
        enabled: track.enabled,
        readyState: track.readyState,
        muted: track.muted,
        settings: track.getSettings ? track.getSettings() : null
      };
    } catch (error) {
      console.error('❌ Error getting track state:', error);
      return { exists: false, error: error.message };
    }
  }
};

export default MediaTrackCleanup;

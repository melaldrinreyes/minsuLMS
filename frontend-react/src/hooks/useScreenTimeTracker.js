import { useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

/**
 * Hook to track user screen time and activity
 * @param {number} enrollmentId - The enrollment ID to track
 * @param {boolean} enabled - Whether tracking is enabled
 */
export function useScreenTimeTracker(enrollmentId, enabled = true) {
  const [isActive, setIsActive] = useState(true);
  const startTimeRef = useRef(Date.now());
  const lastActivityRef = useRef(Date.now());
  const syncIntervalRef = useRef(null);
  const inactivityTimeoutRef = useRef(null);
  const queryClient = useQueryClient();

  const SYNC_INTERVAL = 30000; // Sync every 30 seconds
  const INACTIVITY_THRESHOLD = 60000; // Mark inactive after 1 minute

  // Sync screen time to server
  const syncScreenTime = useCallback(async (seconds) => {
    if (!enrollmentId || !enabled || seconds < 1) return;

    try {
      await api.post(`/enrollments/${enrollmentId}/update-screen-time`, {
        seconds
      });
      
      // Refetch enrollment data to get updated total_screen_time
      queryClient.invalidateQueries(['enrollment', String(enrollmentId)]);
      startTimeRef.current = Date.now(); // Reset start time after sync
    } catch (error) {
      console.error('Failed to sync screen time:', error);
    }
  }, [enrollmentId, enabled, queryClient]);

  // Detect user activity
  const handleActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    
    if (!isActive) {
      setIsActive(true);
      startTimeRef.current = Date.now();
      
      // Update activity status on server
      if (enrollmentId && enabled) {
        api.post(`/enrollments/${enrollmentId}/activity-status`, {
          is_active: true
        }).catch(error => console.error('Failed to update activity status:', error));
      }
    }

    // Reset inactivity timeout
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
    }

    inactivityTimeoutRef.current = setTimeout(() => {
      setIsActive(false);
      
      // Sync accumulated time before marking inactive
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      if (elapsed > 0 && enrollmentId && enabled) {
        syncScreenTime(elapsed);
      }
      
      // Update activity status on server
      if (enrollmentId && enabled) {
        api.post(`/enrollments/${enrollmentId}/activity-status`, {
          is_active: false
        }).catch(error => console.error('Failed to update activity status:', error));
      }
    }, INACTIVITY_THRESHOLD);
  }, [isActive, enrollmentId, enabled, syncScreenTime]);

  // Format seconds to readable time
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  // Set up activity listeners
  useEffect(() => {
    if (!enabled || !enrollmentId) return;

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    events.forEach(event => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Initial activity trigger
    handleActivity();

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
      
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
      }
    };
  }, [enabled, enrollmentId, handleActivity]);

  // Set up sync interval
  useEffect(() => {
    if (!enabled || !enrollmentId) return;

    syncIntervalRef.current = setInterval(() => {
      if (isActive) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        if (elapsed > 0) {
          syncScreenTime(elapsed);
        }
      }
    }, SYNC_INTERVAL);

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [enabled, enrollmentId, isActive, syncScreenTime]);

  // Sync on unmount
  useEffect(() => {
    return () => {
      if (isActive && enrollmentId && enabled) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        if (elapsed > 0) {
          // Use synchronous API call for unmount
          syncScreenTime(elapsed);
        }
      }
    };
  }, [enrollmentId, enabled, isActive, syncScreenTime]);

  return {
    isActive,
    formatTime
  };
}

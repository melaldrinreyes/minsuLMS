import { Clock, Activity } from 'lucide-react';
import './ScreenTimeIndicator.css';

function ScreenTimeIndicator({ 
  totalScreenTime = 0, 
  estimatedDuration, 
  isActive = true, 
  formatTime 
}) {
  const progressPercentage = estimatedDuration 
    ? Math.min((totalScreenTime / (estimatedDuration * 3600)) * 100, 100) 
    : 0;

  return (
    <div className="screen-time-indicator">
      <div className="screen-time-header">
        <div className="screen-time-title">
          <Clock size={18} />
          <span>Screen Time</span>
        </div>
        <div className={`activity-status ${isActive ? 'active' : 'inactive'}`}>
          <Activity size={14} />
          <span>{isActive ? 'Active' : 'Paused'}</span>
        </div>
      </div>

      <div className="screen-time-stats">
        <div className="time-display">
          <span className="time-value">{formatTime(totalScreenTime)}</span>
          {estimatedDuration ? (
            <span className="time-total">/ {estimatedDuration}h</span>
          ) : (
            <span className="time-total">tracking...</span>
          )}
        </div>
        
        {estimatedDuration && (
          <div className="progress-section">
            <div className="progress-bar-container">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <span className="progress-label">{progressPercentage.toFixed(1)}% complete</span>
          </div>
        )}
      </div>

      <div className="screen-time-note">
        <span>⏱️ Time tracked while you're actively learning</span>
      </div>
    </div>
  );
}

export default ScreenTimeIndicator;

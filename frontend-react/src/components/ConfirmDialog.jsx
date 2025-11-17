import { AlertTriangle, X } from 'lucide-react';
import './ConfirmDialog.css';

function ConfirmDialog({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger' // danger, warning, info
}) {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <div className="confirm-dialog-overlay" onClick={onClose}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <button className="confirm-dialog-close" onClick={onClose}>
          <X size={20} />
        </button>
        
        <div className={`confirm-dialog-icon confirm-dialog-icon-${type}`}>
          <AlertTriangle size={48} />
        </div>
        
        <div className="confirm-dialog-content">
          <h2 className="confirm-dialog-title">{title}</h2>
          <p className="confirm-dialog-message">{message}</p>
        </div>
        
        <div className="confirm-dialog-actions">
          <button 
            className="btn-secondary confirm-dialog-btn"
            onClick={onClose}
          >
            {cancelText}
          </button>
          <button 
            className={`btn-${type} confirm-dialog-btn`}
            onClick={handleConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;

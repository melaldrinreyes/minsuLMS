import { Settings as SettingsIcon, Save } from 'lucide-react';
import './AdminPages.css';

function AdminSettings() {
  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Platform Settings</h1>
          <p className="page-subtitle">Configure your LMS platform</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-card">
          <h3>General Settings</h3>
          <div className="form-group">
            <label>Platform Name</label>
            <input type="text" defaultValue="Cisco LMS" className="form-control" />
          </div>
          <div className="form-group">
            <label>Support Email</label>
            <input type="email" defaultValue="support@cisco-lms.com" className="form-control" />
          </div>
          <div className="form-group">
            <label>Time Zone</label>
            <select className="form-control">
              <option>UTC</option>
              <option>America/New_York</option>
              <option>America/Los_Angeles</option>
              <option>Europe/London</option>
            </select>
          </div>
        </div>

        <div className="settings-card">
          <h3>Course Settings</h3>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked />
              <span>Allow students to enroll in courses</span>
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked />
              <span>Require instructor approval for enrollment</span>
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" />
              <span>Enable course reviews and ratings</span>
            </label>
          </div>
        </div>

        <div className="settings-card">
          <h3>Email Notifications</h3>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked />
              <span>Send welcome email to new users</span>
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked />
              <span>Send enrollment confirmation emails</span>
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" />
              <span>Send course completion certificates</span>
            </label>
          </div>
        </div>

        <div className="settings-card">
          <h3>Security Settings</h3>
          <div className="form-group">
            <label>Minimum Password Length</label>
            <input type="number" defaultValue="8" className="form-control" />
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" defaultChecked />
              <span>Require email verification</span>
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" />
              <span>Enable two-factor authentication</span>
            </label>
          </div>
        </div>
      </div>

      <div className="empty-state-page" style={{ marginTop: '2rem' }}>
        <SettingsIcon size={64} />
        <h2>Settings Configuration</h2>
        <p>Settings functionality will be available soon.</p>
        <p className="text-muted">Backend API endpoints need to be implemented to save changes.</p>
      </div>
    </div>
  );
}

export default AdminSettings;

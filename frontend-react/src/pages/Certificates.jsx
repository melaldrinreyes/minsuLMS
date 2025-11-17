import { useQuery } from '@tanstack/react-query';
import { Award, Download, ExternalLink, Calendar, GraduationCap } from 'lucide-react';
import api from '../lib/api';
import './Certificates.css';

function Certificates() {
  const { data: certificates, isLoading } = useQuery({
    queryKey: ['certificates'],
    queryFn: async () => {
      const response = await api.get('/certificates');
      return response.data;
    }
  });

  const downloadCertificate = (cert) => {
    // In a real app, this would generate and download a PDF
    window.open(`/api/certificates/${cert.id}`, '_blank');
  };

  if (isLoading) {
    return <div className="loading">Loading certificates...</div>;
  }

  return (
    <div className="certificates-page">
      <div className="page-header">
        <div className="header-content">
          <Award size={40} className="header-icon" />
          <div>
            <h1>My Certificates</h1>
            <p>View and download your course completion certificates</p>
          </div>
        </div>
      </div>

      {certificates && certificates.length === 0 ? (
        <div className="empty-state">
          <GraduationCap size={64} className="empty-icon" />
          <h3>No certificates yet</h3>
          <p>Complete a course with a passing grade to earn your first certificate!</p>
        </div>
      ) : (
        <div className="certificates-grid">
          {certificates?.map((cert) => (
            <div key={cert.id} className="certificate-card">
              <div className="certificate-badge">
                <Award size={48} />
              </div>
              
              <div className="certificate-content">
                <h3>{cert.course_details?.title || cert.course?.title}</h3>
                
                <div className="certificate-details">
                  <div className="detail-row">
                    <span className="label">Certificate Number:</span>
                    <span className="value cert-number">{cert.certificate_number}</span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Final Grade:</span>
                    <span className={`grade grade-${cert.grade_letter.toLowerCase()}`}>
                      {cert.grade_letter} ({cert.final_grade}%)
                    </span>
                  </div>
                  
                  <div className="detail-row">
                    <Calendar size={16} />
                    <span>Issued: {new Date(cert.issued_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</span>
                  </div>
                  
                  {cert.course_details?.instructor && (
                    <div className="detail-row">
                      <span className="label">Instructor:</span>
                      <span>{cert.course_details.instructor}</span>
                    </div>
                  )}
                </div>

                <div className="certificate-actions">
                  <button 
                    onClick={() => downloadCertificate(cert)}
                    className="btn-download"
                  >
                    <Download size={16} />
                    Download PDF
                  </button>
                  <button 
                    onClick={() => window.open(`/verify/${cert.certificate_number}`, '_blank')}
                    className="btn-verify"
                  >
                    <ExternalLink size={16} />
                    Verify
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Certificates;

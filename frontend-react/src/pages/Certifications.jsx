import { useQuery } from '@tanstack/react-query';
import { Award, BookOpen } from 'lucide-react';
import api from '../lib/api';
import './Certifications.css';

function Certifications() {
  const { data: certifications, isLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  if (isLoading) {
    return <div className="loading">Loading certifications...</div>;
  }

  const categories = [...new Set(certifications?.data?.map((cert) => cert.category))];

  return (
    <div className="certifications-page">
      <div className="certifications-header">
        <h1>Professional Certifications</h1>
        <p>Industry-recognized credentials to advance your career</p>
      </div>

      {categories.map((category) => (
        <section key={category} className="certification-category">
          <h2>{category}</h2>
          <div className="certifications-grid">
            {certifications?.data
              ?.filter((cert) => cert.category === category)
              .map((cert) => (
                <div key={cert.id} className="certification-card">
                  <div className="cert-header">
                    {cert.badge_url ? (
                      <img
                        src={cert.badge_url}
                        alt={cert.name}
                        className="cert-badge"
                      />
                    ) : (
                      <div className="cert-badge-placeholder">
                        <Award size={48} />
                      </div>
                    )}
                  </div>

                  <div className="cert-content">
                    <h3>{cert.name}</h3>
                    <div className="cert-code">{cert.code}</div>
                    <div className="cert-level">{cert.level}</div>
                    <p className="cert-description">{cert.description}</p>

                    <div className="cert-details">
                      {cert.duration_months && (
                        <div className="detail-item">
                          <strong>Valid for:</strong> {cert.duration_months} months
                        </div>
                      )}
                      {cert.exam_fee && (
                        <div className="detail-item">
                          <strong>Exam Fee:</strong> ${cert.exam_fee}
                        </div>
                      )}
                    </div>

                    {cert.courses_count > 0 && (
                      <div className="cert-courses">
                        <BookOpen size={16} />
                        <span>{cert.courses_count} courses available</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default Certifications;

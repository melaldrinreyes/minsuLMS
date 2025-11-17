import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Edit, Trash2, Plus, Award } from 'lucide-react';
import api from '../lib/api';
import './AdminPages.css';

function AdminCertifications() {
  const queryClient = useQueryClient();

  const { data: certifications, isLoading } = useQuery({
    queryKey: ['admin-certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/certifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-certifications']);
    },
  });

  if (isLoading) {
    return <div className="loading">Loading certifications...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Manage Certifications</h1>
          <p className="page-subtitle">View and manage all certifications</p>
        </div>
        {/* <Link to="/admin/certifications/create" className="btn-primary">
          <Plus size={20} />
          Create Certification
        </Link> */}
      </div>

      <div className="cert-grid">
        {certifications?.data?.map((cert) => (
          <div key={cert.id} className="cert-card-admin">
            <div className="cert-card-header">
              <div className="cert-icon-large">
                <Award size={32} />
              </div>
              <div className="cert-actions">
                <Link to={`/admin/certifications/${cert.id}/edit`} className="btn-icon btn-edit">
                  <Edit size={16} />
                </Link>
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this certification?')) {
                      deleteMutation.mutate(cert.id);
                    }
                  }}
                  className="btn-icon btn-delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <h3>{cert.name}</h3>
            <p className="cert-code">{cert.code}</p>
            <p className="cert-description">{cert.description}</p>
            <div className="cert-meta-grid">
              <div className="meta-item">
                <span className="meta-label">Level</span>
                <span className={`level-badge ${cert.level.toLowerCase()}`}>{cert.level}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Category</span>
                <span className="meta-value">{cert.category}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Duration</span>
                <span className="meta-value">{cert.duration_months} months</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Courses</span>
                <span className="meta-value">{cert.courses_count || 0}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminCertifications;

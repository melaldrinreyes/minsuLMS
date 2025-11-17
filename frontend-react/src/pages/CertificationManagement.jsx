import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Award, X } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import './AdminPages.css';

function CertificationManagement() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, cert: null });
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    level: 'Associate',
    category: 'Networking',
    duration_months: '',
    exam_fee: '',
    badge_url: '',
    is_active: true,
  });

  const { data: certificationsData, isLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      const data = response.data.data || response.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const certifications = Array.isArray(certificationsData) ? certificationsData : [];

  const { data: levelsData = [] } = useQuery({
    queryKey: ['certification-levels'],
    queryFn: async () => {
      const response = await api.get('/certification-levels');
      const data = response.data.data || response.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const { data: categoriesData = [] } = useQuery({
    queryKey: ['certification-categories'],
    queryFn: async () => {
      const response = await api.get('/certification-categories');
      const data = response.data.data || response.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const levels = Array.isArray(levelsData) ? levelsData : [];
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/certifications', data);
      return response.data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['certifications'] });
      await queryClient.refetchQueries({ queryKey: ['certifications'] });
      toast.success(data.message || 'Certification created successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(', ') : null) ||
                     'Failed to create certification';
      toast.error(message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/certifications/${id}`, data);
      return response.data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['certifications'] });
      await queryClient.refetchQueries({ queryKey: ['certifications'] });
      toast.success(data.message || 'Certification updated successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(', ') : null) ||
                     'Failed to update certification';
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/certifications/${id}`);
      return response.data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['certifications'] });
      await queryClient.refetchQueries({ queryKey: ['certifications'] });
      toast.success(data.message || 'Certification deleted successfully!');
      setDeleteDialog({ isOpen: false, cert: null });
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to delete certification';
      toast.error(message);
      setDeleteDialog({ isOpen: false, cert: null });
    },
  });

  const openCreateModal = () => {
    setEditingCert(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      level: 'Associate',
      category: 'Networking',
      duration_months: '',
      exam_fee: '',
      badge_url: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cert) => {
    setEditingCert(cert);
    setFormData({
      name: cert.name,
      code: cert.code,
      description: cert.description,
      level: cert.level,
      category: cert.category,
      duration_months: cert.duration_months || '',
      exam_fee: cert.exam_fee || '',
      badge_url: cert.badge_url || '',
      is_active: cert.is_active,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCert(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      duration_months: formData.duration_months ? parseInt(formData.duration_months) : null,
      exam_fee: formData.exam_fee ? parseFloat(formData.exam_fee) : null,
    };

    if (editingCert) {
      updateMutation.mutate({ id: editingCert.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleDeleteClick = (cert) => {
    setDeleteDialog({ isOpen: true, cert });
  };

  const handleDeleteConfirm = () => {
    if (deleteDialog.cert) {
      deleteMutation.mutate(deleteDialog.cert.id);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading certifications...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Certification Management</h1>
          <p className="page-subtitle">Manage certification programs</p>
        </div>
        <button onClick={openCreateModal} className="btn-primary">
          <Plus size={20} />
          Add Certification
        </button>
      </div>

      <div className="certifications-grid">
        {certifications.length === 0 ? (
          <div className="empty-state">
            <Award size={48} />
            <p>No certifications found. Click "Add Certification" to create one.</p>
          </div>
        ) : (
          certifications.map((cert) => (
            <div key={cert.id} className="certification-card">
              <div className="certification-badge">
                {cert.badge_url ? (
                <img src={cert.badge_url} alt={cert.name} />
              ) : (
                <Award size={48} />
              )}
            </div>
            <div className="certification-info">
              <div className="certification-header">
                <h3>{cert.name}</h3>
                <span className={`cert-status ${cert.is_active ? 'active' : 'inactive'}`}>
                  {cert.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="certification-code">{cert.code}</p>
              <p className="certification-description">{cert.description}</p>
              <div className="certification-meta">
                <span className="meta-item">
                  <strong>Level:</strong> {cert.level}
                </span>
                <span className="meta-item">
                  <strong>Category:</strong> {cert.category}
                </span>
                {cert.duration_months && (
                  <span className="meta-item">
                    <strong>Duration:</strong> {cert.duration_months} months
                  </span>
                )}
                {cert.exam_fee && (
                  <span className="meta-item">
                    <strong>Exam Fee:</strong> ${cert.exam_fee}
                  </span>
                )}
                <span className="meta-item">
                  <strong>Courses:</strong> {cert.courses_count || 0}
                </span>
              </div>
            </div>
            <div className="certification-actions">
              <button
                onClick={() => openEditModal(cert)}
                className="btn-small btn-edit"
              >
                <Edit size={16} />
                Edit
              </button>
              <button
                onClick={() => handleDeleteClick(cert)}
                className="btn-small btn-danger"
                disabled={deleteMutation.isPending}
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        )))}
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingCert ? 'Edit Certification' : 'Create Certification'}</h2>
              <button onClick={closeModal} className="modal-close">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>Certification Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., CCNA 200-301"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Certification Code *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., CCNA-200-301"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Level *</label>
                  <select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    required
                  >
                    {levels?.map((level) => (
                      <option key={level.id} value={level.name}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  >
                    {categories?.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Duration (months)</label>
                  <input
                    type="number"
                    value={formData.duration_months}
                    onChange={(e) => setFormData({ ...formData, duration_months: e.target.value })}
                    placeholder="e.g., 36"
                    min="1"
                  />
                </div>

                <div className="form-group">
                  <label>Exam Fee ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.exam_fee}
                    onChange={(e) => setFormData({ ...formData, exam_fee: e.target.value })}
                    placeholder="e.g., 300"
                    min="0"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows="4"
                  placeholder="Describe the certification..."
                  required
                />
              </div>

              <div className="form-group">
                <label>Badge URL</label>
                <input
                  type="url"
                  value={formData.badge_url}
                  onChange={(e) => setFormData({ ...formData, badge_url: e.target.value })}
                  placeholder="https://example.com/badge.png"
                />
              </div>

              <div className="form-group-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <span>Active (visible to users)</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingCert ? 'Update Certification' : 'Create Certification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, cert: null })}
        onConfirm={handleDeleteConfirm}
        title="Delete Certification"
        message={`Are you sure you want to delete "${deleteDialog.cert?.name}"? This will affect all associated courses.`}
        confirmText="Delete Certification"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
}

export default CertificationManagement;

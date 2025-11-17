import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Tag, X } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import './AdminPages.css';

function CertificationSettings() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('levels');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, item: null, type: null });
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    order: 1,
    is_active: true,
  });

  const { data: levelsData, isLoading: levelsLoading } = useQuery({
    queryKey: ['certification-levels'],
    queryFn: async () => {
      const response = await api.get('/certification-levels');
      const data = response.data.data || response.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['certification-categories'],
    queryFn: async () => {
      const response = await api.get('/certification-categories');
      const data = response.data.data || response.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const levels = Array.isArray(levelsData) ? levelsData : [];
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  const createLevelMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/certification-levels', data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-levels']);
      toast.success(data.message || 'Level created successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(', ') : null) ||
                     'Failed to create level';
      toast.error(message);
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/certification-levels/${id}`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-levels']);
      toast.success(data.message || 'Level updated successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to update level';
      toast.error(message);
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/certification-levels/${id}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-levels']);
      toast.success(data.message || 'Level deleted successfully!');
      setDeleteDialog({ isOpen: false, item: null, type: null });
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to delete level';
      toast.error(message);
      setDeleteDialog({ isOpen: false, item: null, type: null });
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/certification-categories', data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-categories']);
      toast.success(data.message || 'Category created successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(', ') : null) ||
                     'Failed to create category';
      toast.error(message);
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/certification-categories/${id}`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-categories']);
      toast.success(data.message || 'Category updated successfully!');
      closeModal();
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to update category';
      toast.error(message);
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/certification-categories/${id}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['certification-categories']);
      toast.success(data.message || 'Category deleted successfully!');
      setDeleteDialog({ isOpen: false, item: null, type: null });
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to delete category';
      toast.error(message);
      setDeleteDialog({ isOpen: false, item: null, type: null });
    },
  });

  const openCreateModal = (type) => {
    setEditingItem(null);
    setFormData({
      name: '',
      description: '',
      order: type === 'level' ? (levels?.length || 0) + 1 : 1,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item, type) => {
    setEditingItem({ ...item, type });
    setFormData({
      name: item.name,
      description: item.description || '',
      order: item.order || 1,
      is_active: item.is_active,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = { ...formData };

    if (editingItem) {
      if (editingItem.type === 'level') {
        updateLevelMutation.mutate({ id: editingItem.id, data: submitData });
      } else {
        updateCategoryMutation.mutate({ id: editingItem.id, data: submitData });
      }
    } else {
      if (activeTab === 'levels') {
        createLevelMutation.mutate(submitData);
      } else {
        createCategoryMutation.mutate(submitData);
      }
    }
  };

  const handleDeleteClick = (item, type) => {
    setDeleteDialog({ isOpen: true, item, type });
  };

  const handleDeleteConfirm = () => {
    if (deleteDialog.item && deleteDialog.type) {
      if (deleteDialog.type === 'level') {
        deleteLevelMutation.mutate(deleteDialog.item.id);
      } else {
        deleteCategoryMutation.mutate(deleteDialog.item.id);
      }
    }
  };

  const isLoading = levelsLoading || categoriesLoading;

  if (isLoading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Certification Settings</h1>
          <p className="page-subtitle">Manage levels and categories</p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'levels' ? 'active' : ''}`}
          onClick={() => setActiveTab('levels')}
        >
          <Tag size={18} />
          Levels
        </button>
        <button
          className={`tab ${activeTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <Tag size={18} />
          Categories
        </button>
      </div>

      {activeTab === 'levels' && (
        <div className="settings-section">
          <div className="section-header">
            <h2>Certification Levels</h2>
            <button onClick={() => openCreateModal('level')} className="btn-primary">
              <Plus size={20} />
              Add Level
            </button>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Name</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {levels?.map((level) => (
                <tr key={level.id}>
                  <td>{level.order}</td>
                  <td>{level.name}</td>
                  <td>
                    <span className={`status-badge ${level.is_active ? 'active' : 'inactive'}`}>
                      {level.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        onClick={() => openEditModal(level, 'level')}
                        className="btn-small btn-edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(level, 'level')}
                        className="btn-small btn-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="settings-section">
          <div className="section-header">
            <h2>Certification Categories</h2>
            <button onClick={() => openCreateModal('category')} className="btn-primary">
              <Plus size={20} />
              Add Category
            </button>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories?.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td>{category.description}</td>
                  <td>
                    <span className={`status-badge ${category.is_active ? 'active' : 'inactive'}`}>
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        onClick={() => openEditModal(category, 'category')}
                        className="btn-small btn-edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(category, 'category')}
                        className="btn-small btn-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingItem
                  ? `Edit ${editingItem.type === 'level' ? 'Level' : 'Category'}`
                  : `Create ${activeTab === 'levels' ? 'Level' : 'Category'}`}
              </h2>
              <button onClick={closeModal} className="modal-close">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Professional"
                  required
                />
              </div>

              {(activeTab === 'categories' || editingItem?.type === 'category') && (
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="3"
                    placeholder="Describe the category..."
                  />
                </div>
              )}

              {(activeTab === 'levels' || editingItem?.type === 'level') && (
                <div className="form-group">
                  <label>Order *</label>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                    min="1"
                    required
                  />
                </div>
              )}

              <div className="form-group-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, item: null, type: null })}
        onConfirm={handleDeleteConfirm}
        title={`Delete ${deleteDialog.type === 'level' ? 'Level' : 'Category'}`}
        message={`Are you sure you want to delete "${deleteDialog.item?.name}"? This action cannot be undone.`}
        type="danger"
      />
    </div>
  );
}

export default CertificationSettings;

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { toast } from 'react-toastify';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getNewsById, createNews, updateNews } from '../../services/newsApi';
import ContentRender from "../../components/ContentRender/ContentRender";
import './EditNews.css';

const EditNews = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNewItem = id === 'new';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    title: '',
    description: '',
    date: '',
    slug: ''
  });

  // Load existing data if editing
  useEffect(() => {
    const fetchNewsById = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getNewsById(id);
        if (res.success && res.data) {
          const item = res.data.data || res.data;
          setFormData({
            id: item._id,
            title: item.title,
            description: item.description,
            date: item.date,
            slug: item.slug
          });
        } else {
          setError(res.error || 'News item not found');
        }
      } catch {
        setError('News item not found');
      } finally {
        setLoading(false);
      }
    };
    if (!isNewItem) {
      fetchNewsById();
    }
  }, [id, isNewItem]);

  // Clear messages when form changes
  const clearMessages = useCallback(() => {
    setError('');
    setSuccess('');
  }, []);

  // Auto-generate slug from title
  const generateSlug = useCallback((title) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }, []);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };

      // Auto-generate slug when title changes
      if (name === 'title') {
        updated.slug = generateSlug(value);
      }

      return updated;
    });
    clearMessages();
  }, [clearMessages, generateSlug]);

  const handleDescriptionChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, description: value }));
    clearMessages();
  }, [clearMessages]);

  const handleDateChange = useCallback((e) => {
    const dateValue = e.target.value;
    const [year, month, day] = dateValue.split('-').map(Number);
    const formatted = dateValue
      ? new Date(year, month - 1, day).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).toUpperCase()
      : '';

    setFormData(prev => ({ ...prev, date: formatted }));
    clearMessages();
  }, [clearMessages]);

  const validateForm = useCallback(() => {
    const validations = [
      { field: 'title', message: 'Title is required' },
      { field: 'description', message: 'Description is required' },
      { field: 'date', message: 'Date is required' },
      { field: 'slug', message: 'Slug is required' }
    ];

    for (const { field, message } of validations) {
      const value = formData[field];
      if (!value || (typeof value === 'string' && !value.trim())) {
        setError(message);
        return false;
      }
    }

    if (!/^[\p{L}\p{N}-]+$/u.test(formData.slug)) {
      setError('Slug can only contain letters, numbers, and hyphens');
      return false;
    }

    return true;
  }, [formData]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    clearMessages();
   
    try {
      let res;
      if (isNewItem) {
        res = await createNews(formData);
      } else {
        res = await updateNews(formData.id || formData._id, formData);
      }
      if (res.success) {
        setSuccess(res.data?.message || 'Item saved successfully!');
        toast.success(res.data?.message || 'Item saved successfully!');
        setTimeout(() => navigate('/news'), 1500);
      } else {
        setError(res.error || 'Failed to save item. Please try again.');
        toast.error(res.error || 'Failed to save item. Please try again.');
        setLoading(false);
      }
    } catch (err) {
      setError('Failed to save item. Please try again.');
      setLoading(false);
    }
  }, [formData, validateForm, clearMessages, navigate]);

  const handleCancel = useCallback(() => {
    navigate('/news');
  }, [navigate]);



  // Convert date format for input (from "MONTH DD, YYYY" to "YYYY-MM-DD")
  const getDateInputValue = useCallback(() => {
    if (!formData.date) return '';
    const isoDate = formData.date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoDate) return isoDate[1];

    try {
      const date = new Date(formData.date);
      if (Number.isNaN(date.getTime())) return '';
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return '';
    }
  }, [formData.date]);

  return (
    <DashboardLayout>
      <div className="edit-news-page">
        <div className="edit-form-card">
          <div className="edit-form-header">
            <h1 className="edit-form-title">
              {isNewItem ? 'Add News Item' : 'Edit News Item'}
            </h1>
            <p className="edit-form-subtitle">
              {isNewItem
                ? 'Create a new news announcement or event'
                : `Editing: ${formData.title || 'Loading...'}`
              }
            </p>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {success && <div className="success-banner">{success}</div>}

          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group form-group-full">
              <label htmlFor="title" className="form-label form-label-required">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                className="form-input"
                placeholder="Enter news title"
                value={formData.title}
                onChange={handleChange}
                required
              />
              <p className="form-help-text">The main headline of the news item</p>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="date" className="form-label form-label-required">
                  Date
                </label>
                <input
                  type="date"
                  id="date"
                  name="date"
                  className="form-input"
                  value={getDateInputValue()}
                  onChange={handleDateChange}
                  required
                />
                <p className="form-help-text">Publication date of the news item</p>
              </div>

              <div className="form-group">
                <label htmlFor="slug" className="form-label form-label-required">
                  Slug
                </label>
                <input
                  type="text"
                  id="slug"
                  name="slug"
                  className="form-input"
                  placeholder="url-friendly-slug"
                  value={formData.slug}
                  disabled
                  readOnly
                  required
                />
                <p className="form-help-text">Auto-generated from title (letters, numbers, and hyphens)</p>
              </div>
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="description" className="form-label form-label-required">
                Description
              </label>
              <div className="editor-wrapper">
                <ReactQuill
                  theme="snow"
                  value={formData.description || ''}
                  onChange={handleDescriptionChange}
                  modules={{
                    toolbar: [
                      [{ 'header': [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline', 'strike'],
                      [{ 'color': [] }, { 'background': [] }],
                      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                      [{ 'align': [] }],
                      ['link', 'image'],
                      ['blockquote', 'code-block'],
                      [{ 'indent': '-1' }, { 'indent': '+1' }],
                      ['clean']
                    ]
                  }}
                  formats={[
                    'header',
                    'bold', 'italic', 'underline', 'strike',
                    'color', 'background',
                    'list', 'bullet',
                    'align',
                    'link', 'image',
                    'blockquote', 'code-block',
                    'indent'
                  ]}
                  style={{ height: '300px' }}
                />
              </div>
              <p className="form-help-text">
                Use the toolbar to format text, add links, images, and more.
              </p>

              {formData.description && formData.description.trim() && (
                <>
                  <button
                    type="button"
                    className="preview-toggle"
                    onClick={() => setShowPreview(!showPreview)}
                  >
                    {showPreview ? 'Hide Preview' : 'Show Preview'}
                  </button>

                  {showPreview && (
                    <div className="html-preview">
                      {/* <div dangerouslySetInnerHTML={{ __html: formData.description }} /> */}
                      <div
                        className="content-description"
                        dangerouslySetInnerHTML={{
                          __html: ContentRender(formData.description),
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-save"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save News Item'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EditNews;

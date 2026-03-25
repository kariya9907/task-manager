/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function ProjectModal({ isOpen, onClose, onSave, onDelete, project }) {
  const [formData, setFormData] = useState({
    name: '',
    status: 'todo',
    progress: 0,
    due_date: '',
    priority: 'medium',
    memo: ''
  });

  useEffect(() => {
    if (project) {
      setFormData({
        name: project.name || '',
        status: project.status || 'todo',
        progress: project.progress || 0,
        due_date: project.due_date || '',
        priority: project.priority || 'medium',
        memo: project.memo || '',
        id: project.id,
        created_at: project.created_at
      });
    } else {
      setFormData({
        name: '',
        status: 'todo',
        progress: 0,
        due_date: '',
        priority: 'medium',
        memo: ''
      });
    }
  }, [project, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    
    const isNew = !project;
    onSave({
      ...formData,
      id: isNew ? uuidv4() : formData.id,
      created_at: isNew ? new Date().toISOString() : formData.created_at
    });
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm('この案件を削除してもよろしいですか？')) {
      onDelete(project.id);
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{project ? '案件を編集' : '新規案件を追加'}</h2>
          <button className="btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>案件名 *</label>
            <input 
              type="text" 
              className="form-control" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
              autoFocus
              placeholder="例：ウェブサイトリニューアル"
            />
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: '1 1 100px' }}>
              <label>優先度</label>
              <select 
                className="form-control"
                value={formData.priority}
                onChange={(e) => setFormData({...formData, priority: e.target.value})}
              >
                <option value="high">高 (High)</option>
                <option value="medium">中 (Medium)</option>
                <option value="low">低 (Low)</option>
              </select>
            </div>

            <div className="form-group" style={{ flex: '1 1 120px' }}>
              <label>ステータス</label>
              <select 
                className="form-control"
                value={formData.status}
                onChange={(e) => {
                  const newStatus = e.target.value;
                  const newProgress = newStatus === 'done' ? 100 : formData.progress === 100 ? 90 : formData.progress;
                  setFormData({...formData, status: newStatus, progress: newProgress});
                }}
              >
                <option value="todo">未着手</option>
                <option value="in-progress">進行中</option>
                <option value="done">完了</option>
              </select>
            </div>
            
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label>進捗率: {formData.progress}%</label>
              <input 
                type="range" 
                min="0" max="100" step="5"
                className="form-control" 
                style={{ padding: 0, height: 'auto', background: 'none', border: 'none', marginTop: '0.5rem' }}
                value={formData.progress}
                onChange={(e) => {
                  const newProgress = parseInt(e.target.value);
                  const newStatus = newProgress === 100 ? 'done' : formData.status === 'done' ? 'in-progress' : formData.status;
                  setFormData({...formData, progress: newProgress, status: newStatus});
                }}
              />
            </div>
          </div>
          
          <div className="form-group">
            <label>期限</label>
            <input 
              type="date" 
              className="form-control" 
              value={formData.due_date}
              onChange={(e) => setFormData({...formData, due_date: e.target.value})}
            />
          </div>
          
          <div className="form-group">
            <label>メモ</label>
            <textarea 
              className="form-control" 
              value={formData.memo}
              onChange={(e) => setFormData({...formData, memo: e.target.value})}
              placeholder="案件に関する補足情報..."
            ></textarea>
          </div>
          
          <div className="modal-actions" style={{ justifyContent: project ? 'space-between' : 'flex-end' }}>
            {project ? (
              <button type="button" className="btn-danger" onClick={handleDelete} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trash2 size={16} /> 削除
              </button>
            ) : <div />}
            
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>キャンセル</button>
              <button type="submit" className="btn-primary">保存する</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

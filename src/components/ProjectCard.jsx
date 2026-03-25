/* eslint-disable */
import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Clock, Edit2 } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';

export default function ProjectCard({ project, onEditProject, isOverlay }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: project.id,
    data: { type: 'Project', project }
  });

  const dateObj = project.due_date ? new Date(project.due_date) : null;
  const isOverdue = dateObj && !isToday(dateObj) && isPast(dateObj) && project.status !== 'done';
  const progressClass = project.progress === 100 ? 'safe' : (project.progress > 0 ? 'normal' : 'warning');
  
  const priorityClass = project.priority || 'medium';
  const priorityLabels = { high: '高', medium: '中', low: '低' };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1, // original card becomes transparent
  };

  if (isOverlay) {
    style.opacity = 1;
    style.transform = 'none'; // let DragOverlay handle transform natively
    style.cursor = 'grabbing';
    style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.4)';
    style.background = 'rgba(30, 41, 59, 1)';
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`project-card ${isOverlay ? 'is-overlay' : ''}`}
      onClick={(e) => {
        // Prevent click if dragging or clicked buttons
        onEditProject();
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span className={`priority-badge priority-${priorityClass}`}>
            {priorityLabels[priorityClass]}
          </span>
          <h3>{project.name}</h3>
        </div>
        <button 
          className="btn-icon" 
          style={{ width: 24, height: 24, padding: 0, opacity: 0.6 }}
          onClick={(e) => {
            e.stopPropagation();
            onEditProject();
          }}
        >
          <Edit2 size={14} />
        </button>
      </div>
      
      {project.memo && <p className="memo">{project.memo}</p>}
      
      <div className="progress-container">
        <div className="progress-bar-bg">
          <div 
            className={`progress-bar-fill ${progressClass}`} 
            style={{ width: `${project.progress}%` }} 
          />
        </div>
        <span className="progress-percentage">{project.progress}%</span>
      </div>

      <div className="meta">
        <span>
          <Clock size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
          {project.created_at ? format(new Date(project.created_at), 'MM/dd') : 'No Date'}
        </span>
        <span style={{ color: isOverdue ? 'var(--danger-color)' : 'inherit', fontWeight: isOverdue ? 'bold' : 'normal' }}>
          <Calendar size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
          {dateObj ? format(dateObj, 'MM/dd') : '期限なし'}
        </span>
      </div>
    </div>
  );
}

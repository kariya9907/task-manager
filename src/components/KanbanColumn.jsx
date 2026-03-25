/* eslint-disable */
import React, { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import ProjectCard from './ProjectCard';

export default function KanbanColumn({ columnId, title, projects, onEditProject }) {
  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
    data: { type: 'Column' }
  });

  const projectIds = useMemo(() => projects.map(p => p.id), [projects]);

  return (
    <div className="kanban-column glass-panel">
      <div className="column-header">
        <span>{title}</span>
        <span className="badge">{projects.length}</span>
      </div>
      <div 
        className="column-body"
        ref={setNodeRef}
        style={{
          backgroundColor: isOver ? 'rgba(255,255,255,0.02)' : 'transparent',
          transition: 'background-color 0.2s ease',
          minHeight: '200px'
        }}
      >
        <SortableContext items={projectIds} strategy={verticalListSortingStrategy}>
          {projects.map((project) => (
            <ProjectCard 
              key={project.id} 
              project={project} 
              onEditProject={() => onEditProject(project)}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

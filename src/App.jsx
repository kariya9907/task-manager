/* eslint-disable */
import React, { useState, useEffect, useMemo } from 'react';
import { Layers, Plus, Filter } from 'lucide-react';
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { isPast, isToday } from 'date-fns';

import KanbanColumn from './components/KanbanColumn';
import ProjectModal from './components/ProjectModal';
import ProjectCard from './components/ProjectCard';
import { supabase } from './lib/supabase';

const COLUMNS = [
  { id: 'todo', title: '未着手' },
  { id: 'in-progress', title: '進行中' },
  { id: 'done', title: '完了' }
];

function App() {
  const [projects, setProjects] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [activeId, setActiveId] = useState(null);

  // Filter states
  const [filterPriorities, setFilterPriorities] = useState({ 'high': true, 'medium': true, 'low': true });
  const [filterOverdueOnly, setFilterOverdueOnly] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching projects:', error);
    } else {
      setProjects(data || []);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveProject = active.data.current?.type === 'Project';
    const isOverProject = over.data.current?.type === 'Project';
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveProject) return;

    setProjects((prev) => {
      const activeIndex = prev.findIndex((p) => p.id === activeId);
      if (activeIndex < 0) return prev;
      
      if (isOverProject) {
        const overIndex = prev.findIndex((p) => p.id === overId);
        if (overIndex < 0) return prev;
        if (prev[activeIndex].status !== prev[overIndex].status) {
          const newProjects = [...prev];
          newProjects[activeIndex] = { ...newProjects[activeIndex], status: newProjects[overIndex].status };
          return arrayMove(newProjects, activeIndex, overIndex);
        }
        return arrayMove(prev, activeIndex, overIndex);
      }

      if (isOverColumn) {
        if (prev[activeIndex].status !== overId) {
          const newProjects = [...prev];
          newProjects[activeIndex] = { ...newProjects[activeIndex], status: overId };
          return newProjects;
        }
      }

      return prev;
    });
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    const currentActiveId = activeId;
    setActiveId(null);

    if (!over) return;
    
    const draggedProject = projects.find(p => p.id === currentActiveId);
    if (!draggedProject) return;

    let newProgress = draggedProject.progress;
    if (draggedProject.status === 'done' && newProgress < 100) newProgress = 100;
    else if (draggedProject.status !== 'done' && newProgress === 100) newProgress = 90;

    if (newProgress !== draggedProject.progress) {
      const newProjects = projects.map(p => 
        p.id === currentActiveId ? { ...p, progress: newProgress } : p
      );
      setProjects(newProjects);
    }

    const { error } = await supabase
      .from('projects')
      .update({ status: draggedProject.status, progress: newProgress })
      .eq('id', currentActiveId);
      
    if (error) {
      console.error('Error updating status:', error);
      fetchProjects();
    }
  };

  const handleSaveProject = async (savedProject) => {
    const isNew = !projects.some(p => p.id === savedProject.id);
    if (isNew) {
      setProjects([...projects, savedProject]);
      const { error } = await supabase.from('projects').insert([savedProject]);
      if (error) {
        console.error('Error saving project:', error);
        fetchProjects();
      }
    } else {
      setProjects(projects.map(p => p.id === savedProject.id ? savedProject : p));
      const { error } = await supabase.from('projects').update(savedProject).eq('id', savedProject.id);
      if (error) {
        console.error('Error saving project:', error);
        fetchProjects();
      }
    }
  };

  const handleDeleteProject = async (id) => {
    setProjects(projects.filter(p => p.id !== id));
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) {
      console.error('Error deleting project:', error);
      fetchProjects();
    }
  };

  const activeProject = projects.find((p) => p.id === activeId);
  const dropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: {
        active: { opacity: '0.4' }
      }
    })
  };

  // Derive filtered projects mapping from full array
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const prio = p.priority || 'medium';
      if (!filterPriorities[prio]) return false;

      if (filterOverdueOnly) {
        if (!p.due_date) return false;
        const dateObj = new Date(p.due_date);
        const isOverdue = !isToday(dateObj) && isPast(dateObj) && p.status !== 'done';
        if (!isOverdue) return false;
      }
      return true;
    });
  }, [projects, filterPriorities, filterOverdueOnly]);

  return (
    <div className="app-container">
      <header className="app-header glass-panel" style={{ paddingBottom: '0.75rem' }}>
        <h1>
          <Layers size={28} color="#3b82f6" />
          案件進捗ボード
        </h1>
        <button className="btn-primary" onClick={() => { setEditingProject(null); setIsModalOpen(true); }}>
          <Plus size={20} />
          新規案件
        </button>
      </header>

      {/* Filter Bar */}
      <div className="filter-bar glass-panel">
        <div className="filter-group">
          <strong style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Filter size={16} /> 優先度:</strong>
          {['high', 'medium', 'low'].map(prio => (
            <label key={prio} className="filter-label">
              <input 
                type="checkbox" 
                checked={filterPriorities[prio]} 
                onChange={() => setFilterPriorities(p => ({ ...p, [prio]: !p[prio] }))}
              />
              {prio === 'high' ? '高' : prio === 'medium' ? '中' : '低'}
            </label>
          ))}
        </div>
        <div className="filter-group" style={{ marginLeft: 'auto' }}>
          <label className="filter-label" style={{ fontWeight: 'bold' }}>
            <input 
              type="checkbox" 
              checked={filterOverdueOnly} 
              onChange={(e) => setFilterOverdueOnly(e.target.checked)}
            />
            ⚠️ 期限切れのみ
          </label>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="board-container">
          {COLUMNS.map((col) => {
            const colProjects = filteredProjects.filter(p => p.status === col.id);
            return (
              <KanbanColumn 
                key={col.id}
                columnId={col.id}
                title={col.title}
                projects={colProjects}
                onEditProject={(p) => { setEditingProject(p); setIsModalOpen(true); }}
              />
            );
          })}
        </div>
        
        <DragOverlay dropAnimation={dropAnimation}>
          {activeProject ? (
            <ProjectCard project={activeProject} isOverlay onEditProject={() => {}} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <ProjectModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        project={editingProject}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
      />
    </div>
  );
}

export default App;

'use client';

import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { TermPlacement, Season, Semester } from '@/lib/types';
import { FirstLoadWarningModal } from '@/components/modals/FirstLoadWarningModal';
import { YearColumn } from './YearColumn';
import { TermCard } from './TermCard';

export function SequenceEditor() {
  const { placements, selectedDiscipline, moveTerm, swapTerms, violations } = useSequenceStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [warningDismissed, setWarningDismissed] = useState(false);
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  
  // Group placements by year
  const placementsByYear = useMemo(() => {
    const grouped = new Map<number, TermPlacement[]>();
    
    for (const placement of placements) {
      const year = placement.semester.year;
      if (!grouped.has(year)) {
        grouped.set(year, []);
      }
      grouped.get(year)!.push(placement);
    }
    
    // Sort each year's placements by season
    const seasonOrder: Record<Season, number> = { fall: 0, winter: 1, summer: 2 };
    for (const yearPlacements of grouped.values()) {
      yearPlacements.sort((a, b) => seasonOrder[a.semester.season] - seasonOrder[b.semester.season]);
    }
    
    return grouped;
  }, [placements]);
  
  // Get all years that have placements
  const years = useMemo(() => {
    return Array.from(placementsByYear.keys()).sort((a, b) => a - b);
  }, [placementsByYear]);
  
  const activePlacement = activeId 
    ? placements.find(p => p.id === activeId) 
    : null;
  
  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }
  
  function handleDragOver(event: DragOverEvent) {
    setOverId(event.over?.id as string | null);
  }
  
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    
    setActiveId(null);
    setOverId(null);
    
    if (!over) return;
    
    const activeTermId = active.id as string;
    const overTermId = over.id as string;
    
    if (activeTermId === overTermId) return;
    
    // Find the target placement
    const targetPlacement = placements.find(p => p.id === overTermId);
    if (!targetPlacement) return;
    
    // Swap the two terms
    swapTerms(activeTermId, overTermId);
  }
  
   if (!selectedDiscipline) {
     return (
       <div className="flex items-center justify-center h-full w-full">
         {!warningDismissed ? (
           <FirstLoadWarningModal 
             shouldShowAlways={true} 
             onDismiss={() => setWarningDismissed(true)}
           />
         ) : (
           <p className="text-gray-600">Select a discipline to view and modify the term sequence.</p>
         )}
       </div>
     );
   }
  
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="overflow-x-auto">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 min-w-[900px]">
          {years.map(year => (
            <YearColumn
              key={year}
              year={year}
              placements={placementsByYear.get(year) || []}
              violations={violations}
              activeId={activeId}
              overId={overId}
            />
          ))}
        </div>
      </div>
      
      <DragOverlay>
        {activePlacement ? (
          <TermCard
            placement={activePlacement}
            violations={[]}
            isDragging
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

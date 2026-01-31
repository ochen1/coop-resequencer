'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, BookOpen, Briefcase, AlertCircle, AlertTriangle, Calendar, X, Plus } from 'lucide-react';
import { TermPlacement, ConstraintViolation, formatTerm, isGapTerm, isStudyTerm, isWorkTerm } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useSequenceStore } from '@/lib/store/sequenceStore';

interface TermCardProps {
  placement: TermPlacement;
  violations: ConstraintViolation[];
  isDragging?: boolean;
  isActive?: boolean;
  isOver?: boolean;
  onAddGapAfter?: () => void;
}

export function TermCard({ placement, violations, isDragging, isActive, isOver, onAddGapAfter }: TermCardProps) {
  const { removeGap } = useSequenceStore();
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: placement.id, disabled: isGapTerm(placement.term) });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  
  const isGap = isGapTerm(placement.term);
  const isStudy = isStudyTerm(placement.term);
  const isWork = isWorkTerm(placement.term);
  const hasErrors = violations.some(v => v.type === 'error');
  const hasWarnings = violations.some(v => v.type === 'warning');
  
  // Gap term card - minimal
  if (isGap) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="rounded border border-dashed border-gray-300 bg-gray-50/50 px-2 py-1.5 flex items-center justify-between"
      >
        <div className="flex items-center gap-1">
          <Calendar className="h-3 w-3 text-gray-400" />
          <span className="text-xs text-gray-500 italic">Gap</span>
        </div>
        <button
          className="text-gray-400 hover:text-red-500 p-0 flex-shrink-0"
          onClick={() => removeGap(placement.id)}
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    );
  }
  
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'relative rounded border px-2 py-1.5 cursor-grab active:cursor-grabbing transition-all duration-150 group',
        // Base styles
        isStudy 
          ? 'bg-white border-uofa-green/40' 
          : 'bg-uofa-gold/10 border-uofa-gold/40',
        // State styles
        isDragging && 'opacity-50',
        isActive && 'ring-2 ring-uofa-green ring-offset-1 shadow-md z-10',
        isOver && !hasErrors && 'ring-1 ring-uofa-light-green bg-uofa-green/5',
        isOver && hasErrors && 'ring-1 ring-red-400 bg-red-50',
        // Violation styles
        hasErrors && 'border-red-400 bg-red-50/50',
        hasWarnings && !hasErrors && 'border-amber-400 bg-amber-50/50'
      )}
    >
      {/* Content - Compact but readable */}
      <div className="flex items-center gap-1">
        <GripVertical className="h-3 w-3 text-gray-300 flex-shrink-0" />
        
        {isStudy ? (
          <BookOpen className="h-3 w-3 text-uofa-green flex-shrink-0" />
        ) : (
          <Briefcase className="h-3 w-3 text-uofa-gold flex-shrink-0" />
        )}
        
        <span className={cn(
          'font-medium text-xs truncate flex-1',
          isStudy ? 'text-uofa-green' : 'text-gray-700'
        )}>
          {formatTerm(placement.term)}
        </span>
        
        {hasErrors && <AlertCircle className="h-3 w-3 text-red-500 flex-shrink-0" />}
        {hasWarnings && !hasErrors && <AlertTriangle className="h-3 w-3 text-amber-500 flex-shrink-0" />}
      </div>
      
      {/* Add Gap Button (shows on hover) */}
      {onAddGapAfter && (
        <button
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-3.5 px-1.5 text-[8px] font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-white border border-gray-200 rounded shadow-sm text-gray-600 hover:text-uofa-green hover:border-uofa-green flex items-center gap-0.5"
          onClick={(e) => {
            e.stopPropagation();
            onAddGapAfter();
          }}
        >
          <Plus className="h-2 w-2" />
          Gap
        </button>
      )}
    </div>
  );
}

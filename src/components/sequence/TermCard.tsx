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
  
  // Gap term card
  if (isGap) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="relative rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-3 transition-all duration-200"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-500 italic">Gap Semester</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-gray-400 hover:text-destructive"
            onClick={() => removeGap(placement.id)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
        {placement.term.type === 'gap' && placement.term.reason && (
          <p className="mt-1 text-xs text-gray-400 italic">{placement.term.reason}</p>
        )}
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
        'relative rounded-lg border-2 p-3 cursor-grab active:cursor-grabbing transition-all duration-200 group',
        // Base styles
        isStudy 
          ? 'bg-white border-uofa-green' 
          : 'bg-uofa-gold/10 border-uofa-gold',
        // State styles
        isDragging && 'opacity-50',
        isActive && 'ring-2 ring-uofa-green ring-offset-2 scale-[1.02] shadow-lg z-10',
        isOver && !hasErrors && 'ring-2 ring-uofa-light-green bg-uofa-green/5',
        isOver && hasErrors && 'ring-2 ring-destructive bg-destructive/5',
        // Violation styles
        hasErrors && 'border-destructive bg-destructive/5',
        hasWarnings && !hasErrors && 'border-warning bg-warning/10'
      )}
    >
      {/* Drag Handle */}
      <div className="absolute left-1 top-1/2 -translate-y-1/2 text-gray-400">
        <GripVertical className="h-4 w-4" />
      </div>
      
      {/* Content */}
      <div className="ml-4 flex items-center gap-2">
        {/* Icon */}
        {isStudy ? (
          <BookOpen className="h-5 w-5 text-uofa-green flex-shrink-0" />
        ) : (
          <Briefcase className="h-5 w-5 text-uofa-gold flex-shrink-0" />
        )}
        
        {/* Term Name */}
        <div className="flex-1 min-w-0">
          <p className={cn(
            'font-semibold text-sm truncate',
            isStudy ? 'text-uofa-green' : 'text-gray-800'
          )}>
            {formatTerm(placement.term)}
          </p>
        </div>
        
        {/* Violation Indicators */}
        {hasErrors && (
          <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
        )}
        {hasWarnings && !hasErrors && (
          <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0" />
        )}
      </div>
      
      {/* Violation Preview */}
      {violations.length > 0 && (
        <div className="mt-2 ml-4 text-xs text-gray-600">
          <p className="truncate">
            {violations[0].message}
            {violations.length > 1 && ` (+${violations.length - 1} more)`}
          </p>
        </div>
      )}
      
      {/* Add Gap Button (shows on hover) */}
      {onAddGapAfter && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm"
          onClick={(e) => {
            e.stopPropagation();
            onAddGapAfter();
          }}
        >
          <Plus className="h-3 w-3 mr-1" />
          Gap
        </Button>
      )}
    </div>
  );
}

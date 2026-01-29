'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, BookOpen, Briefcase, AlertCircle, AlertTriangle, Calendar, X, Plus } from 'lucide-react';
import { TermPlacement, ConstraintViolation, formatTerm, isGapTerm, isStudyTerm, isWorkTerm } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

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
  
  // Gap term card - compact
  if (isGap) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="relative rounded border border-dashed border-gray-300 bg-gray-50/50 px-2 py-1.5 transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3 w-3 text-gray-400" />
            <span className="text-xs text-gray-500 italic">Gap Semester</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-5 w-5 p-0 text-gray-400 hover:text-destructive"
            onClick={() => removeGap(placement.id)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    );
  }
  
  const cardContent = (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'relative rounded border px-2 py-1.5 cursor-grab active:cursor-grabbing transition-all duration-200 group',
        // Base styles
        isStudy 
          ? 'bg-white border-uofa-green/50' 
          : 'bg-uofa-gold/10 border-uofa-gold/50',
        // State styles
        isDragging && 'opacity-50',
        isActive && 'ring-2 ring-uofa-green ring-offset-1 scale-[1.02] shadow-md z-10',
        isOver && !hasErrors && 'ring-1 ring-uofa-light-green bg-uofa-green/5',
        isOver && hasErrors && 'ring-1 ring-destructive bg-destructive/5',
        // Violation styles
        hasErrors && 'border-destructive bg-destructive/5',
        hasWarnings && !hasErrors && 'border-amber-400 bg-amber-50'
      )}
    >
      {/* Content - Compact */}
      <div className="flex items-center gap-1.5">
        {/* Drag Handle */}
        <GripVertical className="h-3 w-3 text-gray-300 flex-shrink-0" />
        
        {/* Icon */}
        {isStudy ? (
          <BookOpen className="h-3.5 w-3.5 text-uofa-green flex-shrink-0" />
        ) : (
          <Briefcase className="h-3.5 w-3.5 text-uofa-gold flex-shrink-0" />
        )}
        
        {/* Term Name */}
        <span className={cn(
          'font-medium text-xs truncate flex-1',
          isStudy ? 'text-uofa-green' : 'text-gray-800'
        )}>
          {formatTerm(placement.term)}
        </span>
        
        {/* Violation Indicators */}
        {hasErrors && (
          <AlertCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0" />
        )}
        {hasWarnings && !hasErrors && (
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
        )}
      </div>
      
      {/* Violation Preview - Single line, very compact */}
      {violations.length > 0 && (
        <p className="text-[10px] text-gray-500 truncate mt-0.5 ml-5">
          {violations[0].message}
        </p>
      )}
      
      {/* Add Gap Button (shows on hover) */}
      {onAddGapAfter && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-5 px-1.5 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm"
          onClick={(e) => {
            e.stopPropagation();
            onAddGapAfter();
          }}
        >
          <Plus className="h-2.5 w-2.5 mr-0.5" />
          Gap
        </Button>
      )}
    </div>
  );
  
  // Wrap with tooltip if there are violations
  if (violations.length > 0) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {cardContent}
          </TooltipTrigger>
          <TooltipContent side="right" className="max-w-xs">
            <div className="space-y-1">
              {violations.map((v, i) => (
                <p key={i} className={cn(
                  'text-xs',
                  v.type === 'error' ? 'text-red-600' : 'text-amber-600'
                )}>
                  {v.message}
                </p>
              ))}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  return cardContent;
}

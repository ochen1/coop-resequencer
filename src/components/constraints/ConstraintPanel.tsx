'use client';

import { AlertCircle, AlertTriangle, Check } from 'lucide-react';
import { ConstraintViolation } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getViolationSummary } from '@/lib/constraints';

export function ConstraintPanel() {
  const { violations, waivedConstraints, waiveConstraint, unwaiveConstraint, reset, selectedDiscipline } = useSequenceStore();
  
  if (!selectedDiscipline) return null;
  
  const summary = getViolationSummary(violations);
  const hasViolations = violations.length > 0;
  const waivedCount = waivedConstraints.size;
  
  if (!hasViolations) {
    return (
      <div className="flex items-center gap-2 py-2 text-uofa-green">
        <Check className="h-4 w-4" />
        <span className="text-sm font-medium">No constraint violations</span>
      </div>
    );
  }
  
  return (
    <div className="space-y-2">
      {violations.map((violation) => (
        <ViolationCard 
          key={violation.id} 
          violation={violation}
          onWaive={() => waiveConstraint(violation.id)}
        />
      ))}
      
      {waivedCount > 0 && (
        <p className="text-xs text-gray-500 pt-1">
          {waivedCount} constraint{waivedCount !== 1 ? 's' : ''} waived
        </p>
      )}
    </div>
  );
}

interface ViolationCardProps {
  violation: ConstraintViolation;
  onWaive: () => void;
}

function ViolationCard({ violation, onWaive }: ViolationCardProps) {
  const isError = violation.type === 'error';
  
  return (
    <div
      className={cn(
        'rounded px-3 py-2 text-sm flex items-start gap-2',
        isError 
          ? 'bg-red-50 border border-red-100' 
          : 'bg-amber-50 border border-amber-100'
      )}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
      )}
      
      <div className="flex-1 min-w-0">
        <p className={cn(
          'font-medium text-xs',
          isError ? 'text-red-700' : 'text-amber-800'
        )}>
          {violation.message}
        </p>
        {violation.details && (
          <p className="text-[11px] text-gray-600 mt-0.5">
            {violation.details}
          </p>
        )}
      </div>
      
      {violation.waivable && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onWaive}
          className="text-[10px] h-5 px-2 text-amber-600 hover:text-amber-700 hover:bg-amber-100"
        >
          Waive
        </Button>
      )}
    </div>
  );
}

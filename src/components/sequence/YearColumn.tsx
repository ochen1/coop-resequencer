'use client';

import { useMemo } from 'react';
import { TermPlacement, ConstraintViolation, Season } from '@/lib/types';
import { TermCard } from './TermCard';
import { getViolationsForTerm } from '@/lib/constraints';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { AlertCircle, AlertTriangle } from 'lucide-react';

interface YearColumnProps {
  year: number;
  placements: TermPlacement[];
  violations: ConstraintViolation[];
  activeId: string | null;
  overId: string | null;
}

const seasonLabels: Record<Season, string> = {
  fall: 'F',
  winter: 'W',
  summer: 'S'
};

export function YearColumn({ year, placements, violations, activeId, overId }: YearColumnProps) {
  const { addGap } = useSequenceStore();
  
  // Sort by season order
  const seasonOrder: Record<Season, number> = { fall: 0, winter: 1, summer: 2 };
  const sortedPlacements = [...placements].sort(
    (a, b) => seasonOrder[a.semester.season] - seasonOrder[b.semester.season]
  );
  
  // Get all violations for this year (based on affected term IDs)
  const yearViolations = useMemo(() => {
    const termIds = new Set(placements.map(p => p.id));
    return violations.filter(v => 
      v.affectedTermIds?.some(id => termIds.has(id))
    );
  }, [placements, violations]);
  
  const hasErrors = yearViolations.some(v => v.type === 'error');
  const hasWarnings = yearViolations.some(v => v.type === 'warning') && !hasErrors;
  
  return (
    <div className="flex flex-col">
      {/* Year Card */}
      <div className="bg-gray-50 rounded-md border border-gray-200 overflow-hidden flex-1">
        {/* Year Header - Compact */}
        <div className="bg-uofa-green text-white px-2 py-1 text-center">
          <h3 className="font-semibold text-xs">Year {year}</h3>
        </div>
        
        {/* Term Slots - Compact spacing */}
        <div className="p-1 space-y-1">
          {sortedPlacements.map((placement, index) => {
            const termViolations = getViolationsForTerm(placement.id, violations);
            const isActive = activeId === placement.id;
            const isOver = overId === placement.id;
            const isLast = index === sortedPlacements.length - 1;
            
            return (
              <div key={placement.id} className="relative">
                {/* Season Label - Minimal */}
                <div className="text-[9px] text-gray-400 mb-0.5 font-medium uppercase tracking-wider pl-0.5">
                  {seasonLabels[placement.semester.season]}
                </div>
                
                {/* Term Card */}
                <TermCard
                  placement={placement}
                  violations={termViolations}
                  isActive={isActive}
                  isOver={isOver}
                  onAddGapAfter={!isLast ? () => addGap(placement.id) : undefined}
                />
              </div>
            );
          })}
          
          {/* Empty state if no placements */}
          {sortedPlacements.length === 0 && (
            <div className="text-center text-gray-400 py-3 text-[10px]">
              No terms
            </div>
          )}
        </div>
      </div>
      
      {/* Violations for this year - show ALL */}
      {yearViolations.length > 0 && (
        <div className="mt-1 space-y-0.5">
          {yearViolations.map((v, i) => (
            <div 
              key={v.id || i}
              className={`text-[10px] px-1.5 py-1 rounded flex items-start gap-1 ${
                v.type === 'error' 
                  ? 'bg-red-50 text-red-700 border border-red-100' 
                  : 'bg-amber-50 text-amber-700 border border-amber-100'
              }`}
            >
              {v.type === 'error' 
                ? <AlertCircle className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                : <AlertTriangle className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
              }
              <span className="leading-tight">{v.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

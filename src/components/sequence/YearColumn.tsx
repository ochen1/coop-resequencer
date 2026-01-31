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
  const { addGap, startYear } = useSequenceStore();
  
  // Calculate the academic year label (e.g., "2025/2026")
  const academicYear = `${startYear + year - 1}/${startYear + year}`;
  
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
  
  // Helper to get full season label with year (e.g., "Fall 2023")
  const getSeasonLabel = (placement: TermPlacement) => {
    const seasonMap: Record<Season, string> = {
      fall: 'Fall',
      winter: 'Winter',
      summer: 'Summer'
    };
    // Calculate actual calendar year from startYear and semester year
    const calendarYear = startYear + placement.semester.year - 1;
    return `${seasonMap[placement.semester.season]} ${calendarYear}`;
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Year Card */}
      <div className="bg-gray-50 rounded border border-gray-200 overflow-hidden flex-1 flex flex-col min-h-0">
         {/* Year Header */}
         <div className="bg-uofa-green text-white px-3 py-1.5 text-center flex-shrink-0">
           <h3 className="font-semibold text-sm">Year {year}</h3>
           <p className="text-xs text-green-100">{academicYear}</p>
         </div>
        
        {/* Term Slots */}
        <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
          {sortedPlacements.map((placement, index) => {
            const termViolations = getViolationsForTerm(placement.id, violations);
            const isActive = activeId === placement.id;
            const isOver = overId === placement.id;
            const isLast = index === sortedPlacements.length - 1;
            
            return (
              <div key={placement.id} className="relative">
                {/* Season Label with Year (e.g., F23) */}
                <div className="text-xs text-gray-500 font-semibold mb-1 pl-0.5">
                  {getSeasonLabel(placement)}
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
            <div className="text-center text-gray-400 py-4 text-sm">
              -
            </div>
          )}
        </div>
      </div>
      
      {/* Violations for this year - show ALL, inline */}
      {yearViolations.length > 0 && (
        <div className="mt-1.5 space-y-1">
          {yearViolations.map((v, i) => (
            <div 
              key={v.id || i}
              className={`text-xs px-2 py-1.5 rounded flex items-start gap-1 ${
                v.type === 'error' 
                  ? 'bg-red-50 text-red-700 border border-red-200' 
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {v.type === 'error' 
                ? <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                : <AlertTriangle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              }
              <span className="leading-tight text-xs">{v.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

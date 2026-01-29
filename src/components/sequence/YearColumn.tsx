'use client';

import { TermPlacement, ConstraintViolation, Season } from '@/lib/types';
import { TermCard } from './TermCard';
import { getViolationsForTerm } from '@/lib/constraints';
import { useSequenceStore } from '@/lib/store/sequenceStore';

interface YearColumnProps {
  year: number;
  placements: TermPlacement[];
  violations: ConstraintViolation[];
  activeId: string | null;
  overId: string | null;
}

const seasonLabels: Record<Season, string> = {
  fall: 'Fall',
  winter: 'Winter',
  summer: 'Summer'
};

export function YearColumn({ year, placements, violations, activeId, overId }: YearColumnProps) {
  const { addGap } = useSequenceStore();
  
  // Sort by season order
  const seasonOrder: Record<Season, number> = { fall: 0, winter: 1, summer: 2 };
  const sortedPlacements = [...placements].sort(
    (a, b) => seasonOrder[a.semester.season] - seasonOrder[b.semester.season]
  );
  
  return (
    <div className="bg-gray-50 rounded-md border border-gray-200 overflow-hidden">
      {/* Year Header - Compact */}
      <div className="bg-uofa-green text-white px-2 py-1.5 text-center">
        <h3 className="font-semibold text-sm">Year {year}</h3>
      </div>
      
      {/* Term Slots - Compact spacing */}
      <div className="p-1.5 space-y-1.5">
        {sortedPlacements.map((placement, index) => {
          const termViolations = getViolationsForTerm(placement.id, violations);
          const isActive = activeId === placement.id;
          const isOver = overId === placement.id;
          const isLast = index === sortedPlacements.length - 1;
          
          return (
            <div key={placement.id} className="relative">
              {/* Season Label - Smaller */}
              <div className="text-[10px] text-gray-400 mb-0.5 font-medium uppercase tracking-wide">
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
          <div className="text-center text-gray-400 py-4 text-xs">
            No terms
          </div>
        )}
      </div>
    </div>
  );
}

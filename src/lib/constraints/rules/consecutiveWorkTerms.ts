import { TermPlacement, ConstraintViolation, compareSemesters, formatSemester } from '@/lib/types';

/**
 * Check for consecutive work terms exceeding 12 months (3 terms)
 * From additional_constraints.txt:
 * - Maximum length of a work term is 12 months (4 WKEXP back to back are not permitted)
 */
export function checkConsecutiveWorkTerms(placements: TermPlacement[]): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  // Sort placements by semester
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  
  // Find consecutive work terms
  let consecutiveCount = 0;
  let consecutiveStart = -1;
  
  for (let i = 0; i < sorted.length; i++) {
    const placement = sorted[i];
    
    if (placement.term.type === 'work') {
      if (consecutiveCount === 0) {
        consecutiveStart = i;
      }
      consecutiveCount++;
      
      // Check if we've exceeded 3 consecutive (which would be 4 WKEXP = 12+ months)
      if (consecutiveCount >= 4) {
        const affectedIds = sorted
          .slice(consecutiveStart, i + 1)
          .map(p => p.id);
        
        violations.push({
          id: `consecutive-work-terms-${consecutiveStart}`,
          type: 'error',
          rule: 'consecutive_work_terms',
          message: `Maximum 3 consecutive work terms allowed (12 months)`,
          details: `Found ${consecutiveCount} consecutive work terms starting from ${formatSemester(sorted[consecutiveStart].semester)}`,
          affectedTermIds: affectedIds,
          waivable: false
        });
        break; // Only report once
      }
    } else {
      consecutiveCount = 0;
      consecutiveStart = -1;
    }
  }
  
  return violations;
}

import { TermPlacement, ConstraintViolation, compareSemesters, formatTerm } from '@/lib/types';

/**
 * Check graduation limit constraint
 * Students must graduate within 6 years of entering the discipline
 * Year 1 is qualifying year, so Years 2-7 are available (but Year 7 is pushing it)
 */
export function checkGraduationLimit(
  placements: TermPlacement[],
  startYear: number = 2024
): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  // Sort placements by semester
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  
  if (sorted.length === 0) return violations;
  
  const lastPlacement = sorted[sorted.length - 1];
  
  // Calculate academic years from start
  // Year 2 Fall = start, Year 7 Winter = 6 years later (max)
  // Maximum is Year 7 (6 years after Year 1 qualifying)
  const maxYear = 7;
  
  if (lastPlacement.semester.year > maxYear) {
    violations.push({
      id: 'graduation-limit-exceeded',
      type: 'error',
      rule: 'graduation_limit',
      message: `Sequence exceeds 6-year graduation limit`,
      details: `Final term ${formatTerm(lastPlacement.term)} is in Year ${lastPlacement.semester.year}, but graduation must occur by Year 7`,
      affectedTermIds: [lastPlacement.id],
      waivable: false
    });
  }
  
  // Also check if approaching limit (warning at Year 6+)
  if (lastPlacement.semester.year >= 6 && lastPlacement.semester.year <= 7) {
    // Only warn if there are still future terms needed
    const hasStudy8 = placements.some(p => p.term.type === 'study' && p.term.number === 8);
    if (!hasStudy8) {
      violations.push({
        id: 'graduation-limit-warning',
        type: 'warning',
        rule: 'graduation_limit',
        message: `Sequence is approaching 6-year graduation limit`,
        details: `Current sequence ends in Year ${lastPlacement.semester.year}. Ensure all required terms fit within Year 7.`,
        affectedTermIds: [lastPlacement.id],
        waivable: true
      });
    }
  }
  
  return violations;
}

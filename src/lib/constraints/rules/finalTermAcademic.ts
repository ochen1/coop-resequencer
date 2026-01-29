import { TermPlacement, ConstraintViolation, compareSemesters, formatTerm, formatSemester } from '@/lib/types';

/**
 * Check that final term is academic (study term)
 * From additional_constraints.txt:
 * - Your final term prior to graduation must be an academic, i.e. a "study" term (e.g. Study 8)
 */
export function checkFinalTermAcademic(placements: TermPlacement[]): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  if (placements.length === 0) return violations;
  
  // Sort placements by semester
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  const lastPlacement = sorted[sorted.length - 1];
  
  if (lastPlacement.term.type === 'work') {
    violations.push({
      id: 'final-term-not-academic',
      type: 'error',
      rule: 'final_term_academic',
      message: `Final term must be an academic (study) term`,
      details: `Current final term is ${formatTerm(lastPlacement.term)} in ${formatSemester(lastPlacement.semester)}. The final term before graduation must be a Study term.`,
      affectedTermIds: [lastPlacement.id],
      waivable: false
    });
  }
  
  return violations;
}

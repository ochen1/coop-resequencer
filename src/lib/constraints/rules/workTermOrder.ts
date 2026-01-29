import { TermPlacement, ConstraintViolation, isSemesterBefore, formatTerm, formatSemester } from '@/lib/types';

/**
 * Check work term ordering constraints (waivable)
 * From additional_constraints.txt:
 * - Study 4 before Work Term 2
 * - Study 5 before Work Term 3
 * - Study 6 before Work Term 5
 */
export function checkWorkTermOrder(placements: TermPlacement[]): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  const rules: { study: number; work: number }[] = [
    { study: 4, work: 2 },
    { study: 5, work: 3 },
    { study: 6, work: 5 }
  ];
  
  for (const rule of rules) {
    const studyPlacement = placements.find(
      p => p.term.type === 'study' && p.term.number === rule.study
    );
    const workPlacement = placements.find(
      p => p.term.type === 'work' && p.term.number === rule.work
    );
    
    if (studyPlacement && workPlacement) {
      if (!isSemesterBefore(studyPlacement.semester, workPlacement.semester)) {
        violations.push({
          id: `work-order-study${rule.study}-work${rule.work}`,
          type: 'warning',
          rule: 'work_term_order',
          message: `Study ${rule.study} should be completed before Work Term ${rule.work}`,
          details: `Current sequence has ${formatTerm(workPlacement.term)} (${formatSemester(workPlacement.semester)}) before or during ${formatTerm(studyPlacement.term)} (${formatSemester(studyPlacement.semester)})`,
          affectedTermIds: [studyPlacement.id, workPlacement.id],
          waivable: true
        });
      }
    }
  }
  
  return violations;
}

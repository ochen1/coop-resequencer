import { TermPlacement, ConstraintViolation, compareSemesters, formatTerm, formatSemester, isStudyTerm, isWorkTerm, isGapTerm } from '@/lib/types';

/**
 * Check that study terms are sequentially numbered in chronological order
 * e.g., Study 3 must come before Study 4, Study 4 before Study 5, etc.
 */
export function checkTermNumbering(placements: TermPlacement[]): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  // Sort placements by semester
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  
  // Check study terms
  const studyTerms = sorted.filter(p => isStudyTerm(p.term));
  for (let i = 1; i < studyTerms.length; i++) {
    const prev = studyTerms[i - 1];
    const curr = studyTerms[i];
    
    if (isStudyTerm(prev.term) && isStudyTerm(curr.term)) {
      if (curr.term.number < prev.term.number) {
        violations.push({
          id: `study-order-${prev.id}-${curr.id}`,
          type: 'error',
          rule: 'term_numbering',
          message: `Study terms must be in sequential order`,
          details: `${formatTerm(prev.term)} (${formatSemester(prev.semester)}) comes before ${formatTerm(curr.term)} (${formatSemester(curr.semester)}), but Study ${prev.term.number} > Study ${curr.term.number}`,
          affectedTermIds: [prev.id, curr.id],
          waivable: false
        });
      } else if (curr.term.number !== prev.term.number + 1) {
        // Check for gaps in study term numbering
        const expectedNumber = prev.term.number + 1;
        violations.push({
          id: `study-gap-${prev.id}-${curr.id}`,
          type: 'warning',
          rule: 'term_numbering',
          message: `Missing Study term(s) in sequence`,
          details: `Expected Study ${expectedNumber} after ${formatTerm(prev.term)}, but found ${formatTerm(curr.term)}`,
          affectedTermIds: [prev.id, curr.id],
          waivable: true
        });
      }
    }
  }
  
  // Check work terms
  const workTerms = sorted.filter(p => isWorkTerm(p.term));
  for (let i = 1; i < workTerms.length; i++) {
    const prev = workTerms[i - 1];
    const curr = workTerms[i];
    
    if (isWorkTerm(prev.term) && isWorkTerm(curr.term)) {
      if (curr.term.number < prev.term.number) {
        violations.push({
          id: `work-order-${prev.id}-${curr.id}`,
          type: 'error',
          rule: 'term_numbering',
          message: `Work terms must be in sequential order`,
          details: `${formatTerm(prev.term)} (${formatSemester(prev.semester)}) comes before ${formatTerm(curr.term)} (${formatSemester(curr.semester)}), but Work ${prev.term.number} > Work ${curr.term.number}`,
          affectedTermIds: [prev.id, curr.id],
          waivable: false
        });
      } else if (curr.term.number !== prev.term.number + 1) {
        // Check for gaps in work term numbering
        const expectedNumber = prev.term.number + 1;
        violations.push({
          id: `work-gap-${prev.id}-${curr.id}`,
          type: 'warning',
          rule: 'term_numbering',
          message: `Missing Work term(s) in sequence`,
          details: `Expected Work Term ${expectedNumber} after ${formatTerm(prev.term)}, but found ${formatTerm(curr.term)}`,
          affectedTermIds: [prev.id, curr.id],
          waivable: true
        });
      }
    }
  }
  
  return violations;
}

/**
 * Auto-renumber terms to ensure sequential ordering after a swap
 * Study terms start at 1 (including Year 1 qualifying year)
 * Work terms start at 1
 */
export function autoRenumberTerms(placements: TermPlacement[]): TermPlacement[] {
  // Filter out gaps for counting, but preserve them in output
  const nonGapPlacements = placements.filter(p => !isGapTerm(p.term));
  const gapPlacements = placements.filter(p => isGapTerm(p.term));
  
  // Sort non-gap placements by semester chronologically
  const sorted = [...nonGapPlacements].sort((a, b) => compareSemesters(a.semester, b.semester));
  
  // Always start from base numbers
  // Study terms start at 1 (Year 1 = Study 1-2, Year 2+ = Study 3+)
  // Work terms start at 1
  let studyCounter = 1;
  let workCounter = 1;
  
  const renumbered = sorted.map(placement => {
    if (isStudyTerm(placement.term)) {
      const newTerm = { type: 'study' as const, number: studyCounter };
      studyCounter++;
      return {
        ...placement,
        term: newTerm,
        id: `study-${newTerm.number}-${placement.semester.year}-${placement.semester.season}`
      };
    } else if (isWorkTerm(placement.term)) {
      const newTerm = { type: 'work' as const, number: workCounter };
      workCounter++;
      return {
        ...placement,
        term: newTerm,
        id: `work-${newTerm.number}-${placement.semester.year}-${placement.semester.season}`
      };
    }
    return placement;
  });
  
  // Add gaps back in
  return [...renumbered, ...gapPlacements].sort((a, b) => compareSemesters(a.semester, b.semester));
}

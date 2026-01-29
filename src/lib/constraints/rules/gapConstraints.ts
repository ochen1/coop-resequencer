import { TermPlacement, ConstraintViolation, compareSemesters, formatSemester, isGapTerm, getNextSemester } from '@/lib/types';

/**
 * Check gap semester constraints
 * - Maximum consecutive gaps
 * - Total gap limit
 * - Impact on graduation timeline
 */
export function checkGapConstraints(
  placements: TermPlacement[],
  maxConsecutiveGaps: number = 2,
  maxTotalGaps: number = 3
): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  // Sort placements by semester
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  
  // Count gaps
  const gaps = sorted.filter(p => isGapTerm(p.term));
  const totalGaps = gaps.length;
  
  // Check total gap limit
  if (totalGaps > maxTotalGaps) {
    violations.push({
      id: 'gap-total-limit',
      type: 'warning',
      rule: 'gap_limit',
      message: `Too many gap semesters`,
      details: `${totalGaps} gap semesters scheduled (recommended max: ${maxTotalGaps}). This may delay graduation.`,
      affectedTermIds: gaps.map(g => g.id),
      waivable: true
    });
  }
  
  // Check consecutive gaps
  let consecutiveCount = 0;
  let consecutiveStart = -1;
  
  for (let i = 0; i < sorted.length; i++) {
    if (isGapTerm(sorted[i].term)) {
      if (consecutiveCount === 0) {
        consecutiveStart = i;
      }
      consecutiveCount++;
      
      if (consecutiveCount > maxConsecutiveGaps) {
        const affectedIds = sorted
          .slice(consecutiveStart, i + 1)
          .map(p => p.id);
        
        violations.push({
          id: `gap-consecutive-${consecutiveStart}`,
          type: 'warning',
          rule: 'gap_limit',
          message: `Many consecutive gap semesters`,
          details: `${consecutiveCount} consecutive gap semesters may affect program continuity and financial aid eligibility.`,
          affectedTermIds: affectedIds,
          waivable: true
        });
        break;
      }
    } else {
      consecutiveCount = 0;
      consecutiveStart = -1;
    }
  }
  
  return violations;
}

/**
 * Detect missing semesters (implicit gaps) in the sequence
 */
export function detectImplicitGaps(placements: TermPlacement[]): TermPlacement[] {
  if (placements.length === 0) return [];
  
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  const result: TermPlacement[] = [];
  
  for (let i = 0; i < sorted.length; i++) {
    result.push(sorted[i]);
    
    if (i < sorted.length - 1) {
      const current = sorted[i].semester;
      const next = sorted[i + 1].semester;
      let expected = getNextSemester(current);
      
      // Fill in any missing semesters as gaps
      while (compareSemesters(expected, next) < 0) {
        result.push({
          id: `gap-implicit-${expected.year}-${expected.season}`,
          term: { type: 'gap' },
          semester: expected,
          isGap: true
        });
        expected = getNextSemester(expected);
      }
    }
  }
  
  return result;
}

/**
 * Add an explicit gap semester to the sequence
 */
export function addGapSemester(
  placements: TermPlacement[],
  afterTermId: string,
  reason?: string
): TermPlacement[] {
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  const targetIndex = sorted.findIndex(p => p.id === afterTermId);
  
  if (targetIndex === -1) return placements;
  
  const afterPlacement = sorted[targetIndex];
  const gapSemester = getNextSemester(afterPlacement.semester);
  
  // Shift all subsequent placements forward by one semester
  const before = sorted.slice(0, targetIndex + 1);
  const after = sorted.slice(targetIndex + 1).map(p => ({
    ...p,
    semester: getNextSemester(p.semester),
    id: `${p.term.type}-${p.term.type !== 'gap' ? (p.term as any).number : 'gap'}-${getNextSemester(p.semester).year}-${getNextSemester(p.semester).season}`
  }));
  
  const gapPlacement: TermPlacement = {
    id: `gap-${gapSemester.year}-${gapSemester.season}`,
    term: { type: 'gap', reason },
    semester: gapSemester,
    isGap: true
  };
  
  return [...before, gapPlacement, ...after];
}

/**
 * Remove a gap semester from the sequence
 */
export function removeGapSemester(
  placements: TermPlacement[],
  gapTermId: string
): TermPlacement[] {
  const sorted = [...placements].sort((a, b) => compareSemesters(a.semester, b.semester));
  const gapIndex = sorted.findIndex(p => p.id === gapTermId);
  
  if (gapIndex === -1 || !isGapTerm(sorted[gapIndex].term)) {
    return placements;
  }
  
  const gapSemester = sorted[gapIndex].semester;
  const before = sorted.slice(0, gapIndex);
  
  // Shift all subsequent placements backward by one semester
  const after = sorted.slice(gapIndex + 1).map(p => {
    const prevSemester = getPreviousSemester(p.semester);
    return {
      ...p,
      semester: prevSemester,
      id: `${p.term.type}-${p.term.type !== 'gap' ? (p.term as any).number : 'gap'}-${prevSemester.year}-${prevSemester.season}`
    };
  });
  
  return [...before, ...after];
}

function getPreviousSemester(semester: { year: number; season: 'fall' | 'winter' | 'summer' }): { year: number; season: 'fall' | 'winter' | 'summer' } {
  const seasonOrder: ('fall' | 'winter' | 'summer')[] = ['fall', 'winter', 'summer'];
  const currentIndex = seasonOrder.indexOf(semester.season);
  
  if (currentIndex === 0) {
    return { year: semester.year - 1, season: 'summer' };
  }
  
  return { year: semester.year, season: seasonOrder[currentIndex - 1] };
}

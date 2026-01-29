import { TermPlacement, Course, ConstraintViolation, isSemesterBefore, formatTerm, formatSemester, Season } from '@/lib/types';

/**
 * Check course term availability
 * Courses are only offered in certain terms (Fall, Winter, Summer)
 */
export function checkTermAvailability(
  placements: TermPlacement[],
  coursesByTerm: Map<number, Course[]>
): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  for (const placement of placements) {
    if (placement.term.type !== 'study') continue;
    
    const courses = coursesByTerm.get(placement.term.number) || [];
    
    for (const course of courses) {
      // Skip if course is offered in all terms or no data
      if (course.offeredTerms.length === 0 || course.offeredTerms.length === 3) {
        continue;
      }
      
      // Check if course is offered in this semester's season
      if (!course.offeredTerms.includes(placement.semester.season)) {
        violations.push({
          id: `term-availability-${course.id}-${placement.id}`,
          type: 'error',
          rule: 'term_availability',
          message: `${course.id} is not offered in ${placement.semester.season} term`,
          details: `${course.name} is typically offered in: ${course.offeredTerms.join(', ')}. Moving ${formatTerm(placement.term)} to ${formatSemester(placement.semester)} would make this course unavailable.`,
          affectedTermIds: [placement.id],
          waivable: false
        });
      }
    }
  }
  
  return violations;
}

/**
 * Simple check without course data (for initial validation)
 * Returns warnings instead of errors since we don't have full course data
 */
export function checkTermAvailabilitySimple(placements: TermPlacement[]): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  // Most engineering courses are offered in Fall and Winter
  // Summer courses are limited - warn about moving study terms to summer
  for (const placement of placements) {
    if (placement.term.type === 'study' && placement.semester.season === 'summer') {
      // Study terms in summer are unusual and may have course availability issues
      violations.push({
        id: `summer-study-warning-${placement.id}`,
        type: 'warning',
        rule: 'term_availability',
        message: `${formatTerm(placement.term)} in Summer may have limited course availability`,
        details: `Most engineering courses are offered in Fall and Winter terms. Some courses required for ${formatTerm(placement.term)} may not be available in Summer.`,
        affectedTermIds: [placement.id],
        waivable: true
      });
    }
  }
  
  return violations;
}

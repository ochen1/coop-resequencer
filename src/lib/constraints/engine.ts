import { TermPlacement, Course, ConstraintViolation, CourseSchedule, CourseConflict, isGapTerm } from '@/lib/types';
import { checkWorkTermOrder } from './rules/workTermOrder';
import { checkConsecutiveWorkTerms } from './rules/consecutiveWorkTerms';
import { checkGraduationLimit } from './rules/graduationLimit';
import { checkFinalTermAcademic } from './rules/finalTermAcademic';
import { checkTermAvailability, checkTermAvailabilitySimple } from './rules/termAvailability';
import { checkPrerequisites } from './rules/prerequisites';
import { checkCorequisites } from './rules/corequisites';
import { checkTermNumbering, autoRenumberTerms } from './rules/termNumbering';
import { checkGapConstraints, detectImplicitGaps, addGapSemester, removeGapSemester } from './rules/gapConstraints';

export interface ValidationOptions {
  /** Course data by study term number */
  coursesByTerm?: Map<number, Course[]>;
  /** All courses map for detailed checking */
  allCourses?: Map<string, Course>;
  /** Starting calendar year */
  startYear?: number;
  /** Set of waived constraint IDs */
  waivedConstraints?: Set<string>;
  /** Skip course-dependent validations (prereqs, coreqs, availability) */
  skipCourseValidation?: boolean;
  /** Include term numbering validation */
  checkNumbering?: boolean;
  /** Include gap constraint validation */
  checkGaps?: boolean;
  /** Auto-renumber terms after validation */
  autoRenumber?: boolean;
}

/**
 * Validate a sequence of term placements against all constraints
 */
export function validateSequence(
  placements: TermPlacement[],
  options: ValidationOptions = {}
): ConstraintViolation[] {
  const {
    coursesByTerm = new Map(),
    startYear = new Date().getFullYear(),
    waivedConstraints = new Set(),
    skipCourseValidation = false,
    checkNumbering = true,
    checkGaps = true
  } = options;
  
  // Filter out gap terms for most validations
  const nonGapPlacements = placements.filter(p => !isGapTerm(p.term));
  
  const allViolations: ConstraintViolation[] = [];
  
  // 1. Work term ordering (waivable)
  allViolations.push(...checkWorkTermOrder(nonGapPlacements));
  
  // 2. Consecutive work terms (hard constraint)
  allViolations.push(...checkConsecutiveWorkTerms(nonGapPlacements));
  
  // 3. Graduation limit
  allViolations.push(...checkGraduationLimit(placements, startYear));
  
  // 4. Final term must be academic
  allViolations.push(...checkFinalTermAcademic(nonGapPlacements));
  
  // 5. Term numbering (study 3 before 4, etc.)
  if (checkNumbering) {
    allViolations.push(...checkTermNumbering(nonGapPlacements));
  }
  
  // 6. Gap constraints
  if (checkGaps) {
    allViolations.push(...checkGapConstraints(placements));
  }
  
  // Course-dependent validations
  if (!skipCourseValidation && coursesByTerm.size > 0) {
    // 7. Term availability
    allViolations.push(...checkTermAvailability(nonGapPlacements, coursesByTerm));
    
    // 8. Prerequisites
    allViolations.push(...checkPrerequisites(nonGapPlacements, coursesByTerm));
    
    // 9. Corequisites
    allViolations.push(...checkCorequisites(nonGapPlacements, coursesByTerm));
  } else {
    // Use simple availability check
    allViolations.push(...checkTermAvailabilitySimple(nonGapPlacements));
  }
  
  // Filter out waived constraints
  const activeViolations = allViolations.filter(v => !waivedConstraints.has(v.id));
  
  // Sort: errors first, then warnings
  activeViolations.sort((a, b) => {
    if (a.type === 'error' && b.type === 'warning') return -1;
    if (a.type === 'warning' && b.type === 'error') return 1;
    return 0;
  });
  
  return activeViolations;
}

/**
 * Validate and optionally auto-renumber terms
 */
export function validateAndNormalize(
  placements: TermPlacement[],
  options: ValidationOptions = {}
): { placements: TermPlacement[]; violations: ConstraintViolation[] } {
  let normalizedPlacements = placements;
  
  if (options.autoRenumber) {
    normalizedPlacements = autoRenumberTerms(placements);
  }
  
  const violations = validateSequence(normalizedPlacements, options);
  
  return { placements: normalizedPlacements, violations };
}

/**
 * Check if a proposed move would create new violations
 */
export function validateMove(
  currentPlacements: TermPlacement[],
  termId: string,
  newSemester: { year: number; season: 'fall' | 'winter' | 'summer' },
  options: ValidationOptions = {}
): {
  valid: boolean;
  newViolations: ConstraintViolation[];
  resolvedViolations: ConstraintViolation[];
} {
  // Get current violations
  const currentViolations = validateSequence(currentPlacements, options);
  const currentViolationIds = new Set(currentViolations.map(v => v.id));
  
  // Create new placements with the move
  const newPlacements = currentPlacements.map(p => {
    if (p.id === termId) {
      return { ...p, semester: newSemester };
    }
    return p;
  });
  
  // Get new violations
  const afterViolations = validateSequence(newPlacements, options);
  const afterViolationIds = new Set(afterViolations.map(v => v.id));
  
  // Find new violations (didn't exist before)
  const newViolations = afterViolations.filter(v => !currentViolationIds.has(v.id));
  
  // Find resolved violations (existed before, not anymore)
  const resolvedViolations = currentViolations.filter(v => !afterViolationIds.has(v.id));
  
  // Move is valid if there are no new errors
  const hasNewErrors = newViolations.some(v => v.type === 'error');
  
  return {
    valid: !hasNewErrors,
    newViolations,
    resolvedViolations
  };
}

/**
 * Get all violations affecting a specific term
 */
export function getViolationsForTerm(
  termId: string,
  violations: ConstraintViolation[]
): ConstraintViolation[] {
  return violations.filter(v => v.affectedTermIds.includes(termId));
}

/**
 * Get severity summary
 */
export function getViolationSummary(violations: ConstraintViolation[]): {
  errors: number;
  warnings: number;
  waivable: number;
} {
  return {
    errors: violations.filter(v => v.type === 'error').length,
    warnings: violations.filter(v => v.type === 'warning').length,
    waivable: violations.filter(v => v.waivable).length
  };
}

/**
 * Convert course conflicts to constraint violations
 */
export function conflictsToViolations(conflicts: CourseConflict[]): ConstraintViolation[] {
  return conflicts.map(conflict => ({
    id: `course-conflict-${conflict.courseId}-${conflict.termId}`,
    type: 'error' as const,
    rule: 'course_conflict',
    message: `${conflict.courseId}: ${conflict.reason.replace(/_/g, ' ')}`,
    details: conflict.details,
    affectedTermIds: [conflict.termId],
    waivable: false
  }));
}

// Re-export all rules
export { checkWorkTermOrder } from './rules/workTermOrder';
export { checkConsecutiveWorkTerms } from './rules/consecutiveWorkTerms';
export { checkGraduationLimit } from './rules/graduationLimit';
export { checkFinalTermAcademic } from './rules/finalTermAcademic';
export { checkTermAvailability, checkTermAvailabilitySimple } from './rules/termAvailability';
export { checkPrerequisites } from './rules/prerequisites';
export { checkCorequisites } from './rules/corequisites';
export { checkTermNumbering, autoRenumberTerms } from './rules/termNumbering';
export { checkGapConstraints, detectImplicitGaps, addGapSemester, removeGapSemester } from './rules/gapConstraints';

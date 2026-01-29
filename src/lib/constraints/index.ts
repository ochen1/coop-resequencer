export { 
  validateSequence, 
  validateAndNormalize,
  validateMove, 
  getViolationsForTerm, 
  getViolationSummary,
  conflictsToViolations,
  checkWorkTermOrder,
  checkConsecutiveWorkTerms,
  checkGraduationLimit,
  checkFinalTermAcademic,
  checkTermAvailability,
  checkTermAvailabilitySimple,
  checkPrerequisites,
  checkCorequisites,
  checkTermNumbering,
  autoRenumberTerms,
  checkGapConstraints,
  detectImplicitGaps,
  addGapSemester,
  removeGapSemester
} from './engine';
export type { ValidationOptions } from './engine';

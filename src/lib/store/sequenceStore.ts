import { create } from 'zustand';
import { 
  DisciplineSequence, 
  TermPlacement, 
  ConstraintViolation, 
  Course,
  Corequisite,
  CourseSchedule,
  CourseConflict,
  PrerequisiteGraph,
  Semester,
  Season,
  parseTermString,
  createTermId,
  getNextSemester,
  isGapTerm,
  isStudyTerm,
  isWorkTerm,
  compareSemesters
} from '@/lib/types';
import { normalizeCourseId } from '@/lib/scraper';
import { validateSequence, autoRenumberTerms, addGapSemester, removeGapSemester } from '@/lib/constraints';
import { generateCourseSchedules, buildPrerequisiteGraph, getConflictedCourses } from '@/lib/scheduling/courseScheduler';
import qualifyingYearData from '@/data/qualifying_year.json';

/**
 * Convert legacy string[] corequisites to Corequisite[] format
 * Handles both old format (string[]) and new format (Corequisite[])
 */
function normalizeCorequisites(coreqs: string[] | Corequisite[] | undefined): Corequisite[] {
  if (!coreqs || coreqs.length === 0) return [];
  
  // Check if already in new format
  if (typeof coreqs[0] === 'object' && 'type' in coreqs[0]) {
    return coreqs as Corequisite[];
  }
  
  // Convert from string[] - each is a required corequisite
  return (coreqs as string[]).map(courseId => ({
    type: 'required' as const,
    courses: [courseId]
  }));
}

// Program ID mapping for each discipline
const DISCIPLINE_PROGRAM_MAP: Record<string, string> = {
  'Chemical (CPC), (Clean Energy), (Bioprocessing)': '83881',
  'Civil & Civil (Environmental)': '83887',
  'Computer (Nanoscale System Design) (Software)': '83925',
  'Electrical': '83909',
  'Electrical (Nanoengineering)': '83911',
  'Engineering Physics & Engineering Physics (Nanoengineering)': '83931',
  'Materials': '83914',
  'Mechanical 1*': '83899',
  'Mechanical 1 (new admits from 2025)': '83899',
  'Mechanical 2*': '83906',
  'Mechanical 2 (new admits from 2025)': '83906',
  'Mechanical 3 (Biomedical)': '83907',
  'Mechanical 4*': '83899',
  'Mechatronics & Robotics': '95613',
  'Mining': '83894',
  'Petroleum': '83891'
};

interface SequenceStore {
  // State
  disciplines: DisciplineSequence[];
  selectedDiscipline: DisciplineSequence | null;
  programId: string | null;
  calendarUrl: string | null;
  startYear: number;
  placements: TermPlacement[];
  defaultPlacements: TermPlacement[];
  waivedConstraints: Set<string>;
  violations: ConstraintViolation[];
  isLoading: boolean;
  isLoadingCourses: boolean;
  error: string | null;
  
  // Course data
  coursesByTerm: Map<number, Course[]>;
  allCourses: Map<string, Course>;
  courseSchedules: CourseSchedule[];
  courseConflicts: CourseConflict[];
  prerequisiteGraph: PrerequisiteGraph | null;
  
  // Settings
  showGaps: boolean;
  
  // Actions
  setDisciplines: (disciplines: DisciplineSequence[]) => void;
  selectDiscipline: (discipline: DisciplineSequence) => void;
  loadProgramData: () => Promise<void>;
  setStartYear: (year: number) => void;
  moveTerm: (termId: string, toSemester: Semester) => void;
  swapTerms: (termIdA: string, termIdB: string) => void;
  waiveConstraint: (constraintId: string) => void;
  unwaiveConstraint: (constraintId: string) => void;
  reset: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // New actions
  addGap: (afterTermId: string, reason?: string) => void;
  removeGap: (gapTermId: string) => void;
  setCourseData: (coursesByTerm: Map<number, Course[]>, allCourses: Map<string, Course>) => void;
  refreshSchedules: () => void;
}

/**
 * Convert discipline sequence data to term placements
 * Includes Year 1 (Qualifying Year) Study 1 and Study 2
 */
function disciplineToplacements(discipline: DisciplineSequence, includeYear1: boolean = true): TermPlacement[] {
  const placements: TermPlacement[] = [];
  
  // Add Year 1 (Qualifying Year) - Study 1 (Fall) and Study 2 (Winter)
  if (includeYear1) {
    // Study 1 - Fall Year 1
    placements.push({
      id: createTermId({ type: 'study', number: 1 }, { year: 1, season: 'fall' }),
      term: { type: 'study', number: 1 },
      semester: { year: 1, season: 'fall' }
    });
    
    // Study 2 - Winter Year 1
    placements.push({
      id: createTermId({ type: 'study', number: 2 }, { year: 1, season: 'winter' }),
      term: { type: 'study', number: 2 },
      semester: { year: 1, season: 'winter' }
    });
  }
  
  const processYear = (yearData: { fall: string; winter: string; summer?: string }, yearNum: number) => {
    const seasons: { season: Season; value: string }[] = [
      { season: 'fall', value: yearData.fall },
      { season: 'winter', value: yearData.winter },
    ];
    
    if (yearData.summer) {
      seasons.push({ season: 'summer', value: yearData.summer });
    }
    
    for (const { season, value } of seasons) {
      const term = parseTermString(value);
      if (term) {
        const semester: Semester = { year: yearNum, season };
        placements.push({
          id: createTermId(term, semester),
          term,
          semester
        });
      }
    }
  };
  
  processYear(discipline.year_2, 2);
  processYear(discipline.year_3, 3);
  processYear(discipline.year_4, 4);
  processYear(discipline.year_5 as { fall: string; winter: string; summer?: string }, 5);
  
  return placements;
}

export const useSequenceStore = create<SequenceStore>((set, get) => ({
  // Initial state
  disciplines: [],
  selectedDiscipline: null,
  programId: null,
  calendarUrl: null,
  startYear: new Date().getFullYear(),
  placements: [],
  defaultPlacements: [],
  waivedConstraints: new Set(),
  violations: [],
  isLoading: false,
  isLoadingCourses: false,
  error: null,
  
  // Course data
  coursesByTerm: new Map(),
  allCourses: new Map(),
  courseSchedules: [],
  courseConflicts: [],
  prerequisiteGraph: null,
  
  // Settings
  showGaps: true,
  
  // Actions
  setDisciplines: (disciplines) => set({ disciplines }),
  
  selectDiscipline: (discipline) => {
    const placements = disciplineToplacements(discipline);
    const violations = validateSequence(placements, { skipCourseValidation: true });
    const programId = DISCIPLINE_PROGRAM_MAP[discipline.discipline] || null;
    
    set({
      selectedDiscipline: discipline,
      programId,
      calendarUrl: null,
      placements,
      defaultPlacements: placements.map(p => ({ ...p })),
      violations,
      waivedConstraints: new Set(),
      coursesByTerm: new Map(),
      allCourses: new Map(),
      courseSchedules: [],
      courseConflicts: [],
      prerequisiteGraph: null,
      error: null
    });
    
    // Automatically load program data
    if (programId) {
      get().loadProgramData();
    }
  },
  
  loadProgramData: async () => {
    const { programId, placements } = get();
    
    if (!programId) {
      set({ error: 'No program ID available for this discipline' });
      return;
    }
    
    set({ isLoadingCourses: true, error: null });
    
    try {
      // Fetch program data
      const programResponse = await fetch(`/api/programs/${programId}`);
      const programData = await programResponse.json();
      
      if (!programData.success) {
        throw new Error(programData.error || 'Failed to load program');
      }
      
      const program = programData.data;
      
      // Build coursesByTerm from program data
      const coursesByTerm = new Map<number, Course[]>();
      const allCourses = new Map<string, Course>();
      const courseIdsToFetch: string[] = [];
      
      // Add Year 1 (Qualifying Year) courses first - these have no prerequisites
      // Term 1 = Study 1, Term 2 = Study 2
      for (const term of qualifyingYearData.qualifying_year.terms) {
        const termCourses: Course[] = [];
        for (const programCourse of term.courses) {
          // Find the full course data from year1_courses
          const year1Course = qualifyingYearData.year1_courses.find(
            c => c.id === programCourse.courseId
          );
          if (year1Course) {
            const course: Course = {
              id: year1Course.id,
              department: year1Course.department,
              number: year1Course.number,
              name: year1Course.name,
              units: year1Course.units,
              description: year1Course.description,
              prerequisites: year1Course.prerequisites as any || [],
              corequisites: normalizeCorequisites(year1Course.corequisites as any),
              offeredTerms: year1Course.offeredTerms as Season[],
              lastUpdated: year1Course.lastUpdated
            };
            termCourses.push(course);
            allCourses.set(course.id, course);
          }
        }
        coursesByTerm.set(term.termNumber, termCourses);
      }
      
      // Extract course IDs from discipline-specific program terms
      for (const term of program.terms) {
        if (term.termType === 'study') {
          const termCourses: Course[] = [];
          
          for (const programCourse of term.courses) {
            if (programCourse.courseId && 
                programCourse.courseId !== 'ELECTIVE' && 
                !programCourse.courseId.includes('Elective')) {
              // Normalize course ID for consistent lookups
              const normalizedId = normalizeCourseId(programCourse.courseId);
              courseIdsToFetch.push(normalizedId);
              
              // Create placeholder course with normalized ID
              termCourses.push({
                id: normalizedId,
                department: normalizedId.split('-')[0] || '',
                number: normalizedId.split('-')[1] || '',
                name: programCourse.name || programCourse.courseId,
                units: 3,
                description: '',
                prerequisites: [],
                corequisites: [],
                offeredTerms: [],
                lastUpdated: new Date().toISOString()
              });
            }
          }
          
          coursesByTerm.set(term.termNumber, termCourses);
        }
      }
      
      // Fetch individual course data (in parallel, limited batch)
      const uniqueCourseIds = [...new Set(courseIdsToFetch)];
      const batchSize = 5; // Limit concurrent requests
      
      for (let i = 0; i < uniqueCourseIds.length; i += batchSize) {
        const batch = uniqueCourseIds.slice(i, i + batchSize);
        
        const coursePromises = batch.map(async (courseId) => {
          try {
            const response = await fetch(`/api/courses/${courseId}`);
            const data = await response.json();
            if (data.success) {
              return data.data as Course;
            }
          } catch (e) {
            console.warn(`Failed to fetch course ${courseId}:`, e);
          }
          return null;
        });
        
        const courses = await Promise.all(coursePromises);
        
        // Update allCourses map
        for (const course of courses) {
          if (course) {
            allCourses.set(course.id, course);
          }
        }
      }
      
      // Update coursesByTerm with fetched course data
      for (const [termNumber, termCourses] of coursesByTerm) {
        const updatedCourses = termCourses.map(tc => {
          const fetchedCourse = allCourses.get(tc.id);
          return fetchedCourse || tc;
        });
        coursesByTerm.set(termNumber, updatedCourses);
      }
      
       set({ 
         coursesByTerm, 
         allCourses,
         calendarUrl: program.calendarUrl || null,
         isLoadingCourses: false 
       });
      
      // Refresh schedules with new data
      get().refreshSchedules();
      
    } catch (error) {
      console.error('Error loading program data:', error);
      set({ 
        isLoadingCourses: false, 
        error: error instanceof Error ? error.message : 'Failed to load program data'
      });
    }
  },
  
  setStartYear: (year) => set({ startYear: year }),
  
  moveTerm: (termId, toSemester) => {
    const { placements, waivedConstraints, coursesByTerm } = get();
    
    let newPlacements = placements.map(p => {
      if (p.id === termId) {
        const newId = createTermId(p.term, toSemester);
        return { ...p, id: newId, semester: toSemester };
      }
      return p;
    });
    
    // Always auto-renumber
    newPlacements = autoRenumberTerms(newPlacements);
    
    const violations = validateSequence(newPlacements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints 
    });
    
    set({ placements: newPlacements, violations });
    get().refreshSchedules();
  },
  
  swapTerms: (termIdA, termIdB) => {
    const { placements, waivedConstraints, coursesByTerm } = get();
    
    const placementA = placements.find(p => p.id === termIdA);
    const placementB = placements.find(p => p.id === termIdB);
    
    if (!placementA || !placementB) return;
    
    let newPlacements = placements.map(p => {
      if (p.id === termIdA) {
        const newId = createTermId(p.term, placementB.semester);
        return { ...p, id: newId, semester: placementB.semester };
      }
      if (p.id === termIdB) {
        const newId = createTermId(p.term, placementA.semester);
        return { ...p, id: newId, semester: placementA.semester };
      }
      return p;
    });
    
    // Always auto-renumber
    newPlacements = autoRenumberTerms(newPlacements);
    
    const violations = validateSequence(newPlacements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints 
    });
    
    set({ placements: newPlacements, violations });
    get().refreshSchedules();
  },
  
  addGap: (afterTermId, reason) => {
    const { placements, waivedConstraints, coursesByTerm } = get();
    
    const newPlacements = addGapSemester(placements, afterTermId, reason);
    
    const violations = validateSequence(newPlacements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints,
      checkGaps: true
    });
    
    set({ placements: newPlacements, violations });
    get().refreshSchedules();
  },
  
  removeGap: (gapTermId) => {
    const { placements, waivedConstraints, coursesByTerm } = get();
    
    const newPlacements = removeGapSemester(placements, gapTermId);
    
    const violations = validateSequence(newPlacements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints,
      checkGaps: true
    });
    
    set({ placements: newPlacements, violations });
    get().refreshSchedules();
  },
  
  setCourseData: (coursesByTerm, allCourses) => {
    set({ coursesByTerm, allCourses });
    get().refreshSchedules();
  },
  
  refreshSchedules: () => {
    const { placements, coursesByTerm, allCourses, waivedConstraints } = get();
    
    if (coursesByTerm.size === 0) {
      set({ courseSchedules: [], courseConflicts: [], prerequisiteGraph: null });
      return;
    }
    
    // Generate course schedules
    const schedules = generateCourseSchedules(placements, coursesByTerm, allCourses);
    const conflicts = getConflictedCourses(schedules);
    
    // Build prerequisite graph
    const allCoursesList = Array.from(allCourses.values());
    const graph = buildPrerequisiteGraph(allCoursesList, placements, coursesByTerm);
    
    // Re-validate with course data
    const violations = validateSequence(placements, {
      coursesByTerm,
      allCourses,
      waivedConstraints,
      skipCourseValidation: false
    });
    
    set({ 
      courseSchedules: schedules, 
      courseConflicts: conflicts, 
      prerequisiteGraph: graph,
      violations 
    });
  },
  
  waiveConstraint: (constraintId) => {
    const { waivedConstraints, placements, coursesByTerm } = get();
    const newWaived = new Set(waivedConstraints);
    newWaived.add(constraintId);
    
    const violations = validateSequence(placements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints: newWaived 
    });
    
    set({ waivedConstraints: newWaived, violations });
  },
  
  unwaiveConstraint: (constraintId) => {
    const { waivedConstraints, placements, coursesByTerm } = get();
    const newWaived = new Set(waivedConstraints);
    newWaived.delete(constraintId);
    
    const violations = validateSequence(placements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm,
      waivedConstraints: newWaived 
    });
    
    set({ waivedConstraints: newWaived, violations });
  },
  
  reset: () => {
    const { defaultPlacements, coursesByTerm } = get();
    const placements = defaultPlacements.map(p => ({ ...p }));
    const violations = validateSequence(placements, { 
      skipCourseValidation: coursesByTerm.size === 0,
      coursesByTerm 
    });
    
    set({
      placements,
      waivedConstraints: new Set(),
      violations
    });
    get().refreshSchedules();
  },
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error })
}));

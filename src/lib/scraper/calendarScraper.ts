import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { Program, ProgramTerm, ProgramCourse, Semester, Season } from '@/lib/types';

const CALENDAR_BASE_URL = 'https://calendar.ualberta.ca';

/**
 * Parse program ID from URL
 * e.g., "preview_program.php?catoid=56&poid=83925" -> "83925"
 */
export function parseProgramId(url: string): string {
  const match = url.match(/poid=(\d+)/);
  return match ? match[1] : '';
}

/**
 * Build full URL for a program calendar page
 */
export function buildProgramUrl(programId: string, catoid: string = '56'): string {
  return `${CALENDAR_BASE_URL}/preview_program.php?catoid=${catoid}&poid=${programId}`;
}

/**
 * Parse a semester heading like "Fall Term 3" or "Winter Term 4"
 */
function parseSemesterHeading(heading: string): { season: Season; termNumber: number } | null {
  const match = heading.match(/(Fall|Winter|Summer)\s*(?:Term)?\s*(\d+)?/i);
  if (!match) return null;
  
  const season = match[1].toLowerCase() as Season;
  const termNumber = match[2] ? parseInt(match[2]) : 0;
  
  return { season, termNumber };
}

/**
 * Parse a year heading like "Year 2" or "Year 3"
 */
function parseYearHeading(heading: string): number | null {
  const match = heading.match(/Year\s*(\d+)/i);
  return match ? parseInt(match[1]) : null;
}

/**
 * Extract course information from a list item
 */
function parseCourseItem($: cheerio.CheerioAPI, el: AnyNode): ProgramCourse | null {
  const text = $(el).text().trim();
  const link = $(el).find('a').first();
  
  if (link.length > 0) {
    const linkText = link.text().trim();
    // Parse "ECE 302 - Electronic Devices" or "CMPUT 274 - Introduction to Tangible Computing I"
    // Note: CMPUT has 5 letters, so we need {2,5} not {2,4}
    const match = linkText.match(/^([A-Z]{2,5}(?:\s+[A-Z])?\s*\d{3,4}[A-Z]?)\s*[-–—]\s*(.+)$/);
    
    if (match) {
      const courseId = match[1].replace(/\s+/g, '-').toUpperCase();
      return {
        courseId,
        name: match[2].trim(),
        required: true
      };
    }
  }
  
  // Check for elective placeholders
  if (/elective/i.test(text) || /program.*elective/i.test(text)) {
    return {
      courseId: 'ELECTIVE',
      name: text,
      required: false
    };
  }
  
  // Check for WKEXP courses
  if (/WKEXP/i.test(text)) {
    const match = text.match(/WKEXP\s*(\d{3})/i);
    if (match) {
      return {
        courseId: `WKEXP-${match[1]}`,
        name: text.split('-').slice(1).join('-').trim() || `Work Experience ${match[1]}`,
        required: true
      };
    }
  }
  
  return null;
}

/**
 * Parse program calendar HTML to extract term structure and courses
 */
export function parseProgramHtml(html: string, programId: string): Program {
  const $ = cheerio.load(html);
  
  // Extract program name from title
  const titleEl = $('h1#acalog-page-title, h1').first();
  const fullName = titleEl.text().trim();
  
  // Create short name
  const shortName = fullName
    .replace(/Bachelor of Science in /i, '')
    .replace(/ Co-op/i, '')
    .replace(/ - /g, ': ')
    .trim();
  
  // Determine discipline category
  const discipline = extractDiscipline(fullName);
  
  // Parse terms
  const terms: ProgramTerm[] = [];
  let currentYear = 2;
  let termCounter = 3; // Start from Study 3 (Year 1 is qualifying)
  
  // Find all term sections
  $('h3, h4').each((_, headingEl) => {
    const heading = $(headingEl).text().trim();
    
    // Check for year heading
    const year = parseYearHeading(heading);
    if (year !== null) {
      currentYear = year;
      return;
    }
    
    // Check for semester heading
    const semesterInfo = parseSemesterHeading(heading);
    if (!semesterInfo) return;
    
    const { season, termNumber } = semesterInfo;
    const actualTermNumber = termNumber || termCounter;
    
    // Find courses in this section
    const courses: ProgramCourse[] = [];
    const nextSection = $(headingEl).nextUntil('h3, h4, h2');
    
    nextSection.find('li').each((_, li) => {
      const course = parseCourseItem($, li);
      if (course) {
        courses.push(course);
      }
    });
    
    // Check if this is a work term
    const isWorkTerm = courses.some(c => c.courseId.startsWith('WKEXP'));
    
    if (isWorkTerm || courses.length > 0) {
      terms.push({
        termNumber: actualTermNumber,
        termType: isWorkTerm ? 'work' : 'study',
        semester: {
          year: currentYear,
          season
        },
        courses
      });
      
      if (!isWorkTerm) {
        termCounter++;
      }
    }
  });
  
  return {
    id: programId,
    name: fullName,
    shortName,
    discipline,
    calendarUrl: buildProgramUrl(programId),
    terms,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Extract discipline category from program name
 */
function extractDiscipline(name: string): string {
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('chemical')) return 'Chemical';
  if (lowerName.includes('civil')) return 'Civil';
  if (lowerName.includes('computer')) return 'Computer';
  if (lowerName.includes('electrical') && lowerName.includes('nano')) return 'Electrical (Nanoengineering)';
  if (lowerName.includes('electrical')) return 'Electrical';
  if (lowerName.includes('engineering physics') && lowerName.includes('nano')) return 'Engineering Physics (Nanoengineering)';
  if (lowerName.includes('engineering physics')) return 'Engineering Physics';
  if (lowerName.includes('materials')) return 'Materials';
  if (lowerName.includes('mechatronics')) return 'Mechatronics & Robotics';
  if (lowerName.includes('mechanical') && lowerName.includes('biomedical')) return 'Mechanical (Biomedical)';
  if (lowerName.includes('mechanical')) return 'Mechanical';
  if (lowerName.includes('mining')) return 'Mining';
  if (lowerName.includes('petroleum')) return 'Petroleum';
  
  return 'Engineering';
}

/**
 * Fetch and parse a program from the UofA calendar
 */
export async function fetchProgram(programId: string): Promise<Program> {
  const url = buildProgramUrl(programId);
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'UofA Co-op Resequencer Tool (Educational)'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch program ${programId}: ${response.status}`);
  }
  
  const html = await response.text();
  return parseProgramHtml(html, programId);
}

/**
 * Parse the program index page to get all co-op programs
 */
export function parseProgramIndexHtml(html: string): { id: string; name: string; isCoop: boolean }[] {
  const $ = cheerio.load(html);
  const programs: { id: string; name: string; isCoop: boolean }[] = [];
  
  $('ul.program-list li a').each((_, el) => {
    const href = $(el).attr('href') || '';
    const name = $(el).text().trim();
    const id = parseProgramId(href);
    const isCoop = /co-?op/i.test(name);
    
    if (id) {
      programs.push({ id, name, isCoop });
    }
  });
  
  return programs;
}

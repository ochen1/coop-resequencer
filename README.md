# UAlberta Co-op Resequencer

A web application for University of Alberta Engineering students to plan and validate work term resequencing within the co-op program. Features an interactive drag-and-drop interface to rearrange study and work terms while validating against program constraints in real-time.

![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black)
![React](https://img.shields.io/badge/React-19.2.3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.0-38bdf8)

## Features

### Interactive Term Scheduling
- **Drag-and-drop interface** to rearrange work terms (1-5) and study terms (3-8) across Years 2-5
- **Gap semester management** - Add explicit gaps between terms for career breaks or program adjustments
- **Real-time validation** - Instant feedback on sequence validity as terms are rearranged
- **One-click reset** to restore the default discipline sequence

### Multi-Discipline Support
Supports all 16 Engineering Co-op disciplines:
- Chemical Engineering (CPC, Clean Energy, Bioprocessing)
- Civil & Environmental Engineering
- Computer Engineering (Software, Nanoscale System Design)
- Electrical Engineering (including Nanoengineering)
- Engineering Physics
- Materials Engineering
- Mechanical Engineering (4 variants)
- Mechatronics & Robotics
- Mining & Petroleum Engineering

### Constraint Validation Engine
10 validation rules ensure your sequence is valid:

| Constraint | Type | Description |
|------------|------|-------------|
| Work Term Order | Warning (Waivable) | Study 4 before Work 2, Study 5 before Work 3, etc. |
| Consecutive Work Terms | Error | Maximum 2 work terms back-to-back |
| Graduation Limit | Error | Must graduate within 5 years of start |
| Final Term Academic | Error | Last term must be a study term |
| Term Numbering | Error | Study terms must be sequential (3-4-5-6-7-8) |
| Gap Constraints | Warning (Waivable) | Max 2 consecutive gaps, 3 total |
| Term Availability | Error | Courses must be offered in scheduled semester |
| Prerequisites | Error | All prerequisites completed before dependent courses |
| Corequisites | Error | Corequisites taken same term or earlier |

### Course Data & Prerequisites
- **Automatic course loading** from UAlberta Course Catalog
- **Prerequisite visualization** - See which courses must be completed first
- **Corequisite tracking** - Verify same-term or earlier-term requirements
- **Conflict detection** - Identifies courses that can't be taken as scheduled
- **Direct links** to official course catalog pages

## Getting Started

### Prerequisites
- Node.js 20 or higher
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/coop-resequencer.git
cd coop-resequencer

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
# Create optimized production build
npm run build

# Start production server
npm start
```

## Usage

### Basic Workflow

1. **Select your discipline** from the dropdown menu
2. **Review your default sequence** - terms are displayed in a year-column layout
3. **Drag and drop terms** to rearrange your schedule
4. **Monitor violations** - errors appear in red, warnings in amber
5. **Add gaps** by hovering over a term and clicking the gap button
6. **View course details** by clicking on course badges to see prerequisites
7. **Reset** to restore the default sequence if needed

### Understanding the Display

- **Green cards**: Study terms
- **Gold cards**: Work terms  
- **Dashed cards**: Gap semesters
- **Red border**: Term has validation errors
- **Amber border**: Term has warnings (can be waived)

### Course Prerequisites Panel

Click on any course to see:
- All prerequisites with their scheduled semester
- Corequisites and their status
- Whether requirements are satisfied (green checkmark) or not (red X)
- Link to view full course details in the UAlberta catalog

## Architecture

### Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16 (App Router) |
| Frontend | React 19, TypeScript 5 |
| Styling | TailwindCSS 4 |
| State Management | Zustand 5 |
| Drag & Drop | @dnd-kit |
| UI Components | Radix UI, Lucide Icons |
| Web Scraping | Cheerio |

### Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── disciplines/   # GET all disciplines
│   │   ├── programs/      # GET program details
│   │   ├── courses/       # GET course details
│   │   └── cache/         # Cache management
│   └── page.tsx           # Main application page
├── components/
│   ├── sequence/          # Drag-drop editor components
│   ├── courses/           # Course display components
│   ├── common/            # Shared components
│   └── ui/                # Base UI components
├── lib/
│   ├── types/             # TypeScript type definitions
│   ├── store/             # Zustand state management
│   ├── constraints/       # Validation engine & rules
│   ├── scheduling/        # Course scheduler & prereq graph
│   ├── scraper/           # Web scraping utilities
│   └── cache/             # File-based caching
└── data/
    ├── default_sequences.json   # Discipline sequences
    ├── qualifying_year.json     # Year 1 courses
    └── cache/                   # Cached program/course data
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/disciplines` | GET | Fetch all engineering disciplines |
| `/api/programs/[programId]` | GET | Fetch program details and courses |
| `/api/courses/[courseId]` | GET | Fetch individual course details |
| `/api/cache/refresh` | GET/POST | Get cache stats or clear cache |

### Data Flow

1. **Disciplines loaded** from static JSON on app start
2. **User selects discipline** - triggers program data fetch
3. **Program data fetched** from cache or scraped from UAlberta Calendar
4. **Courses batch-loaded** (5 concurrent requests) with caching
5. **Validation runs** on every sequence change
6. **UI updates** with violations and course conflicts

## Caching

The application uses file-based caching for performance:

- **Program data**: Cached in `src/data/cache/programs/`
- **Course data**: Cached in `src/data/cache/courses/`
- **No expiry**: Data is cached permanently until manually refreshed
- **Cache refresh**: Use the API endpoint or clear cache files manually

## Development

### Available Scripts

```bash
npm run dev      # Start development server with hot reload
npm run build    # Create production build
npm run start    # Run production server
npm run lint     # Run ESLint
```

### Type Checking

```bash
npx tsc --noEmit    # Check types without building
```

### Adding New Constraints

1. Create a new rule file in `src/lib/constraints/rules/`
2. Export the check function
3. Add to the validation pipeline in `src/lib/constraints/engine.ts`

## Data Sources

- **Default Sequences**: Based on official UAlberta Engineering Co-op Program guidelines (October 2025)
- **Course Data**: Scraped from [UAlberta Course Catalog](https://apps.ualberta.ca/catalogue/)
- **Program Data**: Scraped from [UAlberta Course Calendar](https://calendar.ualberta.ca/)

## Disclaimer

This tool is for **planning purposes only**. Always consult your Co-op advisor before making changes to your work term sequence. The university's official requirements and policies take precedence over any information displayed in this application.

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is developed for the University of Alberta Engineering Co-op Program.

## Acknowledgments

- University of Alberta Engineering Co-op Office
- UAlberta Course Catalog and Calendar teams
- All contributors and testers

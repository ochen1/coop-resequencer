'use client';

import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { DisciplineSelector } from '@/components/common/DisciplineSelector';
import { StartYearSelector } from '@/components/common/StartYearSelector';
import { SequenceEditor } from '@/components/sequence/SequenceEditor';
import { CourseConflictsCompact } from '@/components/courses/CourseConflictsCompact';
import { FirstLoadWarningModal } from '@/components/modals/FirstLoadWarningModal';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, AlertTriangle, RotateCcw, ExternalLink } from 'lucide-react';

export default function Home() {
  const { 
    setDisciplines, 
    isLoading, 
    setLoading, 
    error, 
    setError, 
    selectedDiscipline,
    calendarUrl,
    violations,
    reset,
    placements,
    defaultPlacements
  } = useSequenceStore();
  
  // Load disciplines on mount
  useEffect(() => {
    async function loadDisciplines() {
      setLoading(true);
      try {
        const response = await fetch('/api/disciplines');
        const data = await response.json();
        
        if (data.success) {
          setDisciplines(data.data.disciplines);
        } else {
          setError('Failed to load disciplines');
        }
      } catch (err) {
        setError('Failed to connect to server');
      } finally {
        setLoading(false);
      }
    }
    
    loadDisciplines();
  }, [setDisciplines, setLoading, setError]);
  
  const errorCount = violations.filter(v => v.type === 'error').length;
  const warningCount = violations.filter(v => v.type === 'warning').length;
  const hasChanges = JSON.stringify(placements) !== JSON.stringify(defaultPlacements);
  
  const studyCount = placements.filter(p => p.term.type === 'study').length;
  const workCount = placements.filter(p => p.term.type === 'work').length;
  const gapCount = placements.filter(p => p.term.type === 'gap').length;
  
  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      {/* Compact Header */}
      <Header />
      
       {/* Top Bar: Selectors + Options */}
       <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-2">
         <div className="flex flex-wrap items-center gap-4 max-w-full">
           <DisciplineSelector />
           <StartYearSelector />
           
           <div className="flex-1" />
           
           {selectedDiscipline && (
             <>
               {/* Stats inline */}
               <div className="hidden lg:flex items-center gap-3 text-xs text-gray-600">
                 <span>Study: <strong>{studyCount}</strong></span>
                 <span>Work: <strong>{workCount}</strong></span>
                 {gapCount > 0 && <span>Gaps: <strong>{gapCount}</strong></span>}
                 <span className="text-gray-300">|</span>
                 <span>Total: <strong>{placements.length}</strong></span>
               </div>
               
                {/* Error/Warning badges */}
                {(errorCount > 0 || warningCount > 0) && (
                  <div className="flex gap-1.5">
                    {errorCount > 0 && (
                      <Badge variant="destructive" className="text-xs py-0.5 h-6">
                        <AlertCircle className="h-3 w-3 mr-0.5" />
                        {errorCount}
                      </Badge>
                    )}
                    {warningCount > 0 && (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-xs py-0.5 h-6">
                        <AlertTriangle className="h-3 w-3 mr-0.5" />
                        {warningCount}
                      </Badge>
                    )}
                  </div>
                )}
                
                {/* Reset button */}
               <Button
                 variant="outline"
                 size="sm"
                 onClick={reset}
                 disabled={!hasChanges}
                 className="h-6 text-xs px-2.5"
               >
                 <RotateCcw className="h-3 w-3 mr-1" />
                 Reset
               </Button>
               
               {hasChanges && (
                 <span className="text-xs text-amber-600 font-medium">•</span>
               )}
             </>
           )}
         </div>
       </div>
        
        {/* Error State */}
        {error && (
          <div className="flex-shrink-0 mx-4 mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs flex items-center gap-1">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      
      {/* Loading State */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-uofa-green" />
        </div>
      )}
      
       {/* Main Content - Fill remaining height */}
       {!isLoading && (
         <div className="flex-1 overflow-hidden p-4">
           <div className="h-full max-w-full mx-auto flex flex-col">
             {/* Sequence Editor - full width, full height */}
             <div className="flex-1 flex flex-col min-h-0">
               <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex-1 flex flex-col min-h-0">
                 {/* Sequence Header */}
                  <div className="flex-shrink-0 px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-base text-gray-900">
                          {selectedDiscipline 
                            ? selectedDiscipline.discipline
                            : 'Select a Discipline'
                          }
                        </h2>
                        {calendarUrl && (
                          <a
                            href={calendarUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-uofa-green transition-colors"
                            title="Open calendar page"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Drag to swap • Hover for gap options
                      </p>
                    </div>
                  </div>
                 
                 {/* Sequence Grid - scrollable if needed */}
                 <div className="flex-1 overflow-auto p-4 min-h-0">
                   <SequenceEditor />
                 </div>
                 
                 {/* Course Conflicts Row */}
                 {selectedDiscipline && (
                   <div className="flex-shrink-0 border-t border-gray-100 px-4 py-3">
                     <CourseConflictsCompact />
                   </div>
                 )}
               </div>
             </div>
           </div>
         </div>
       )}
       
       {/* Footer */}
       <div className="flex-shrink-0 bg-uofa-green text-white/70 text-xs px-4 py-2 text-center">
         Planning only • Consult your Co-op advisor • © {new Date().getFullYear()} Faculty of Engineering
       </div>
    </div>
  );
}

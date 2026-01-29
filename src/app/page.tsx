'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { DisciplineSelector } from '@/components/common/DisciplineSelector';
import { StartYearSelector } from '@/components/common/StartYearSelector';
import { SequenceEditor } from '@/components/sequence/SequenceEditor';
import { ConstraintPanel } from '@/components/constraints/ConstraintPanel';
import { CourseSchedulePanel } from '@/components/courses/CourseSchedulePanel';
import { PrerequisiteGraphPanel } from '@/components/courses/PrerequisiteGraphPanel';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { AlertCircle, AlertTriangle, ChevronDown, ChevronUp, RotateCcw, Settings, BookOpen, GitBranch } from 'lucide-react';

export default function Home() {
  const { 
    setDisciplines, 
    isLoading, 
    setLoading, 
    error, 
    setError, 
    selectedDiscipline,
    courseConflicts,
    violations,
    autoRenumber,
    toggleAutoRenumber,
    reset,
    placements,
    defaultPlacements
  } = useSequenceStore();
  
  const [showDetails, setShowDetails] = useState(false);
  const [detailsTab, setDetailsTab] = useState<'constraints' | 'courses' | 'prereqs'>('constraints');
  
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
  const conflictCount = courseConflicts.length;
  const hasChanges = JSON.stringify(placements) !== JSON.stringify(defaultPlacements);
  
  const studyCount = placements.filter(p => p.term.type === 'study').length;
  const workCount = placements.filter(p => p.term.type === 'work').length;
  const gapCount = placements.filter(p => p.term.type === 'gap').length;
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 bg-gray-50 overflow-auto">
        <div className="container mx-auto px-3 py-3 max-w-[1600px]">
          {/* Top Bar: Selectors + Options in one row */}
          <div className="flex flex-wrap items-center gap-3 mb-3">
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
                      <Badge variant="destructive" className="text-xs py-0 h-6">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        {errorCount} error{errorCount !== 1 ? 's' : ''}
                      </Badge>
                    )}
                    {warningCount > 0 && (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-xs py-0 h-6">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {warningCount}
                      </Badge>
                    )}
                  </div>
                )}
                
                {/* Auto-renumber toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleAutoRenumber}
                  className="h-7 text-xs gap-1.5"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Auto-renumber: {autoRenumber ? 'On' : 'Off'}
                </Button>
                
                {/* Reset button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={reset}
                  disabled={!hasChanges}
                  className="h-7 text-xs"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset
                </Button>
                
                {hasChanges && (
                  <span className="text-xs text-amber-600 font-medium">Unsaved</span>
                )}
              </>
            )}
          </div>
          
          {/* Error State */}
          {error && (
            <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700 text-sm">
              <AlertTriangle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}
          
          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-uofa-green" />
            </div>
          )}
          
          {/* Main Sequence Editor - Full width */}
          {!isLoading && (
            <>
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm mb-3">
                {/* Sequence Header */}
                <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-gray-900">
                      {selectedDiscipline 
                        ? `${selectedDiscipline.discipline} Sequence`
                        : 'Select a Discipline'
                      }
                    </h2>
                    <p className="text-xs text-gray-500">
                      Drag terms to swap. Hover to add gaps. Errors must be resolved.
                    </p>
                  </div>
                  
                  {selectedDiscipline && (
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="hidden md:inline">Tip: Drag terms to swap positions</span>
                    </div>
                  )}
                </div>
                
                {/* Sequence Grid */}
                <div className="p-2">
                  <SequenceEditor />
                </div>
              </div>
              
              {/* Collapsible Details Panel */}
              {selectedDiscipline && (
                <Collapsible open={showDetails} onOpenChange={setShowDetails}>
                  <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                    {/* Collapsible Header with tabs */}
                    <CollapsibleTrigger asChild>
                      <button className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors rounded-t-lg">
                        <div className="flex items-center gap-4">
                          <span className="font-medium text-sm text-gray-700">Details</span>
                          <div className="flex gap-1">
                            <Badge 
                              variant={detailsTab === 'constraints' ? 'default' : 'outline'} 
                              className="text-xs cursor-pointer"
                              onClick={(e) => { e.stopPropagation(); setDetailsTab('constraints'); setShowDetails(true); }}
                            >
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Constraints
                              {(errorCount + warningCount) > 0 && (
                                <span className="ml-1 bg-white/20 px-1 rounded">{errorCount + warningCount}</span>
                              )}
                            </Badge>
                            <Badge 
                              variant={detailsTab === 'courses' ? 'default' : 'outline'} 
                              className="text-xs cursor-pointer"
                              onClick={(e) => { e.stopPropagation(); setDetailsTab('courses'); setShowDetails(true); }}
                            >
                              <BookOpen className="h-3 w-3 mr-1" />
                              Courses
                              {conflictCount > 0 && (
                                <span className="ml-1 bg-white/20 px-1 rounded">{conflictCount}</span>
                              )}
                            </Badge>
                            <Badge 
                              variant={detailsTab === 'prereqs' ? 'default' : 'outline'} 
                              className="text-xs cursor-pointer"
                              onClick={(e) => { e.stopPropagation(); setDetailsTab('prereqs'); setShowDetails(true); }}
                            >
                              <GitBranch className="h-3 w-3 mr-1" />
                              Prerequisites
                            </Badge>
                          </div>
                        </div>
                        {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="border-t border-gray-100 p-3 max-h-[200px] overflow-auto">
                        {detailsTab === 'constraints' && <ConstraintPanel />}
                        {detailsTab === 'courses' && <CourseSchedulePanel />}
                        {detailsTab === 'prereqs' && <PrerequisiteGraphPanel />}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              )}
            </>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

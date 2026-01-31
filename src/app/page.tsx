'use client';

import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { DisciplineSelector } from '@/components/common/DisciplineSelector';
import { StartYearSelector } from '@/components/common/StartYearSelector';
import { SequenceEditor } from '@/components/sequence/SequenceEditor';
import { PrerequisiteGraphFlow } from '@/components/courses/PrerequisiteGraphFlow';
import { CourseConflictsCompact } from '@/components/courses/CourseConflictsCompact';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, AlertTriangle, RotateCcw, Settings, GitBranch } from 'lucide-react';

export default function Home() {
  const { 
    setDisciplines, 
    isLoading, 
    setLoading, 
    error, 
    setError, 
    selectedDiscipline,
    violations,
    autoRenumber,
    toggleAutoRenumber,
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
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Compact Header */}
      <Header />
      
      {/* Top Bar: Selectors + Options */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-3 max-w-[1800px] mx-auto">
          <DisciplineSelector />
          <StartYearSelector />
          
          <div className="flex-1" />
          
          {selectedDiscipline && (
            <>
              {/* Stats inline */}
              <div className="hidden lg:flex items-center gap-2 text-[11px] text-gray-600">
                <span>Study: <strong>{studyCount}</strong></span>
                <span>Work: <strong>{workCount}</strong></span>
                {gapCount > 0 && <span>Gaps: <strong>{gapCount}</strong></span>}
                <span className="text-gray-300">|</span>
                <span>Total: <strong>{placements.length}</strong></span>
              </div>
              
              {/* Error/Warning badges */}
              {(errorCount > 0 || warningCount > 0) && (
                <div className="flex gap-1">
                  {errorCount > 0 && (
                    <Badge variant="destructive" className="text-[10px] py-0 h-5">
                      <AlertCircle className="h-2.5 w-2.5 mr-0.5" />
                      {errorCount}
                    </Badge>
                  )}
                  {warningCount > 0 && (
                    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[10px] py-0 h-5">
                      <AlertTriangle className="h-2.5 w-2.5 mr-0.5" />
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
                className="h-6 text-[10px] gap-1 px-2"
              >
                <Settings className="h-3 w-3" />
                Auto#: {autoRenumber ? 'On' : 'Off'}
              </Button>
              
              {/* Reset button */}
              <Button
                variant="outline"
                size="sm"
                onClick={reset}
                disabled={!hasChanges}
                className="h-6 text-[10px] px-2"
              >
                <RotateCcw className="h-2.5 w-2.5 mr-0.5" />
                Reset
              </Button>
              
              {hasChanges && (
                <span className="text-[10px] text-amber-600 font-medium">•</span>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Error State */}
      {error && (
        <div className="flex-shrink-0 mx-3 mt-2 p-2 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700 text-xs">
          <AlertTriangle className="h-3 w-3" />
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
        <div className="flex-1 overflow-hidden p-2">
          <div className="h-full max-w-[1800px] mx-auto grid grid-cols-1 xl:grid-cols-4 gap-2">
            {/* Sequence Editor - 3 columns, full height */}
            <div className="xl:col-span-3 h-full flex flex-col min-h-0">
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex-1 flex flex-col min-h-0">
                {/* Sequence Header */}
                <div className="flex-shrink-0 px-3 py-1.5 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-sm text-gray-900">
                      {selectedDiscipline 
                        ? selectedDiscipline.discipline
                        : 'Select a Discipline'
                      }
                    </h2>
                    <p className="text-[10px] text-gray-500">
                      Drag to swap • Hover for gap
                    </p>
                  </div>
                </div>
                
                {/* Sequence Grid - scrollable if needed */}
                <div className="flex-1 overflow-auto p-2 min-h-0">
                  <SequenceEditor />
                </div>
                
                {/* Course Conflicts Row */}
                {selectedDiscipline && (
                  <div className="flex-shrink-0 border-t border-gray-100 px-2 py-1.5">
                    <CourseConflictsCompact />
                  </div>
                )}
              </div>
            </div>
            
            {/* Prerequisite Graph - 1 column, full height */}
            {selectedDiscipline && (
              <div className="xl:col-span-1 h-full min-h-0">
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm h-full flex flex-col min-h-0">
                  <div className="flex-shrink-0 px-2 py-1.5 border-b border-gray-100 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5 text-uofa-green" />
                    <h3 className="font-semibold text-xs text-gray-900">Prerequisites</h3>
                  </div>
                  <div className="flex-1 min-h-0">
                    <PrerequisiteGraphFlow />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Minimal Footer */}
      <div className="flex-shrink-0 bg-uofa-green text-white/70 text-[10px] px-3 py-1 text-center">
        Planning only • Consult your Co-op advisor • © {new Date().getFullYear()} Faculty of Engineering
      </div>
    </div>
  );
}

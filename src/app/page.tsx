'use client';

import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { DisciplineSelector } from '@/components/common/DisciplineSelector';
import { StartYearSelector } from '@/components/common/StartYearSelector';
import { SettingsPanel } from '@/components/common/SettingsPanel';
import { SequenceEditor } from '@/components/sequence/SequenceEditor';
import { ConstraintPanel } from '@/components/constraints/ConstraintPanel';
import { CourseSchedulePanel } from '@/components/courses/CourseSchedulePanel';
import { PrerequisiteGraphPanel } from '@/components/courses/PrerequisiteGraphPanel';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Info, AlertTriangle, BookOpen, GitBranch, AlertCircle, Settings } from 'lucide-react';

export default function Home() {
  const { 
    setDisciplines, 
    isLoading, 
    setLoading, 
    error, 
    setError, 
    selectedDiscipline,
    courseConflicts,
    violations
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
  const conflictCount = courseConflicts.length;
  
  return (
    <>
      <Header />
      
      <main className="flex-1 bg-gray-50">
        <div className="container mx-auto px-4 py-6">
          {/* Welcome Card */}
          <Card className="mb-6 border-uofa-green/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-uofa-green flex items-center gap-2">
                <Info className="h-5 w-5" />
                Plan Your Co-op Sequence
              </CardTitle>
              <CardDescription>
                Use this tool to explore alternative work term sequences. Drag and drop terms to rearrange, 
                add gap semesters if needed, and see real-time validation of constraints. 
                Hover over terms to add a gap after them.
              </CardDescription>
            </CardHeader>
          </Card>
          
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <DisciplineSelector />
            <StartYearSelector />
          </div>
          
          {/* Error State */}
          {error && (
            <Card className="mb-6 border-destructive/50 bg-destructive/5">
              <CardContent className="py-4 flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                <span>{error}</span>
              </CardContent>
            </Card>
          )}
          
          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-uofa-green" />
            </div>
          )}
          
          {/* Main Content */}
          {!isLoading && (
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              {/* Sequence Editor - Takes 3 columns on xl screens */}
              <div className="xl:col-span-3">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {selectedDiscipline 
                            ? `${selectedDiscipline.discipline} Sequence`
                            : 'Term Sequence'
                          }
                        </CardTitle>
                        <CardDescription>
                          Drag terms to swap positions. Hover to add gaps. Errors must be resolved before approval.
                        </CardDescription>
                      </div>
                      {selectedDiscipline && (errorCount > 0 || warningCount > 0) && (
                        <div className="flex gap-2">
                          {errorCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-destructive/10 text-destructive text-xs font-medium rounded">
                              <AlertCircle className="h-3 w-3" />
                              {errorCount} error{errorCount !== 1 ? 's' : ''}
                            </span>
                          )}
                          {warningCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-warning/10 text-warning-foreground text-xs font-medium rounded">
                              <AlertTriangle className="h-3 w-3" />
                              {warningCount} warning{warningCount !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <SequenceEditor />
                  </CardContent>
                </Card>
                
                {/* Course Details Tabs (below main editor on large screens) */}
                {selectedDiscipline && (
                  <Card className="mt-6">
                    <Tabs defaultValue="constraints" className="w-full">
                      <CardHeader className="pb-0">
                        <TabsList className="grid w-full grid-cols-4">
                          <TabsTrigger value="constraints" className="text-xs">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Constraints
                            {(errorCount + warningCount) > 0 && (
                              <span className="ml-1 text-[10px] bg-destructive/20 px-1 rounded">
                                {errorCount + warningCount}
                              </span>
                            )}
                          </TabsTrigger>
                          <TabsTrigger value="courses" className="text-xs">
                            <BookOpen className="h-3 w-3 mr-1" />
                            Courses
                            {conflictCount > 0 && (
                              <span className="ml-1 text-[10px] bg-destructive/20 px-1 rounded">
                                {conflictCount}
                              </span>
                            )}
                          </TabsTrigger>
                          <TabsTrigger value="prereqs" className="text-xs">
                            <GitBranch className="h-3 w-3 mr-1" />
                            Prerequisites
                          </TabsTrigger>
                          <TabsTrigger value="settings" className="text-xs">
                            <Settings className="h-3 w-3 mr-1" />
                            Options
                          </TabsTrigger>
                        </TabsList>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <TabsContent value="constraints" className="m-0">
                          <ConstraintPanel />
                        </TabsContent>
                        <TabsContent value="courses" className="m-0">
                          <CourseSchedulePanel />
                        </TabsContent>
                        <TabsContent value="prereqs" className="m-0">
                          <PrerequisiteGraphPanel />
                        </TabsContent>
                        <TabsContent value="settings" className="m-0">
                          <SettingsPanel />
                        </TabsContent>
                      </CardContent>
                    </Tabs>
                  </Card>
                )}
              </div>
              
              {/* Sidebar - 1 column */}
              <div className="xl:col-span-1 space-y-4">
                <SettingsPanel />
                
                {/* Quick Info */}
                {selectedDiscipline && (
                  <Card className="bg-uofa-gold/10 border-uofa-gold/30">
                    <CardContent className="py-4">
                      <h4 className="font-medium text-sm mb-2">Key Constraints</h4>
                      <ul className="text-xs text-gray-600 space-y-1">
                        <li>• Max 12 months consecutive work</li>
                        <li>• Final term must be Study 8</li>
                        <li>• Graduate within 6 years</li>
                        <li>• Study 4 before Work 2</li>
                        <li>• Study 5 before Work 3</li>
                        <li>• Study 6 before Work 5</li>
                      </ul>
                    </CardContent>
                  </Card>
                )}
                
                {/* Hover Tip */}
                {selectedDiscipline && (
                  <Card className="border-uofa-green/20">
                    <CardContent className="py-4">
                      <h4 className="font-medium text-sm mb-2 text-uofa-green">Tips</h4>
                      <ul className="text-xs text-gray-600 space-y-1">
                        <li>• Drag terms to swap positions</li>
                        <li>• Hover over term to add a gap after it</li>
                        <li>• Click X on gap to remove it</li>
                        <li>• Terms auto-renumber by default</li>
                        <li>• Waive warnings with advisor approval</li>
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </>
  );
}

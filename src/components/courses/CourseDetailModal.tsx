'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { BookOpen, ArrowRight, Loader2 } from 'lucide-react';
import { Course } from '@/lib/types';

interface CourseDetailModalProps {
  courseId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CourseDetailModal({ courseId, open, onOpenChange }: CourseDetailModalProps) {
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (!courseId || !open) {
      setCourse(null);
      return;
    }
    
    async function loadCourse() {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/courses/${courseId}`);
        const data = await response.json();
        
        if (data.success) {
          setCourse(data.data);
        } else {
          setError(data.error || 'Failed to load course');
        }
      } catch (err) {
        setError('Failed to connect to server');
      } finally {
        setLoading(false);
      }
    }
    
    loadCourse();
  }, [courseId, open]);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-uofa-green" />
            {courseId || 'Course Details'}
          </DialogTitle>
          <DialogDescription>
            Course information and prerequisites
          </DialogDescription>
        </DialogHeader>
        
        {loading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-uofa-green" />
          </div>
        )}
        
        {error && (
          <div className="text-destructive text-sm py-4">
            {error}
          </div>
        )}
        
        {course && !loading && (
          <ScrollArea className="max-h-[400px]">
            <div className="space-y-4">
              {/* Course Title */}
              <div>
                <h3 className="font-semibold text-lg text-gray-900">{course.name}</h3>
                <p className="text-sm text-gray-500">
                  {course.id} - {course.units} units
                </p>
              </div>
              
              <Separator />
              
              {/* Description */}
              <div>
                <h4 className="font-medium text-sm mb-2">Description</h4>
                <p className="text-sm text-gray-600">{course.description}</p>
              </div>
              
              {/* Term Availability */}
              <div>
                <h4 className="font-medium text-sm mb-2">Typically Offered</h4>
                <div className="flex gap-2">
                  {course.offeredTerms.length > 0 ? (
                    course.offeredTerms.map(term => (
                      <Badge key={term} variant="outline" className="capitalize">
                        {term}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-gray-500">No data available</span>
                  )}
                </div>
              </div>
              
              {/* Prerequisites */}
              {course.prerequisites.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm mb-2">Prerequisites</h4>
                  <div className="space-y-2">
                    {course.prerequisites.map((prereq, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <ArrowRight className="h-3 w-3 text-gray-400" />
                        {prereq.type === 'one_of' ? (
                          <span>
                            One of: {prereq.courses.join(' or ')}
                          </span>
                        ) : (
                          <span>{prereq.courses.join(', ')}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Corequisites */}
              {course.corequisites.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm mb-2">Corequisites</h4>
                  <div className="flex gap-2 flex-wrap">
                    {course.corequisites.map(coreq => (
                      <Badge key={coreq} variant="secondary">
                        {coreq}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Cache info */}
              <div className="text-xs text-gray-400 pt-2">
                Last updated: {new Date(course.lastUpdated).toLocaleDateString()}
              </div>
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}

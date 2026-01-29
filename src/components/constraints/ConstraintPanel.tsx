'use client';

import { AlertCircle, AlertTriangle, X, Check } from 'lucide-react';
import { ConstraintViolation } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { getViolationSummary } from '@/lib/constraints';

export function ConstraintPanel() {
  const { violations, waivedConstraints, waiveConstraint, unwaiveConstraint, reset, selectedDiscipline } = useSequenceStore();
  
  if (!selectedDiscipline) return null;
  
  const summary = getViolationSummary(violations);
  const hasViolations = violations.length > 0;
  
  // Get waived violations for display
  const waivedCount = waivedConstraints.size;
  
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-t-lg border-b">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-gray-900">Constraints</h3>
          {hasViolations ? (
            <div className="flex gap-1">
              {summary.errors > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {summary.errors} error{summary.errors !== 1 ? 's' : ''}
                </Badge>
              )}
              {summary.warnings > 0 && (
                <Badge className="bg-warning text-warning-foreground text-xs">
                  {summary.warnings} warning{summary.warnings !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          ) : (
            <Badge className="bg-uofa-green text-white text-xs">
              All clear
            </Badge>
          )}
        </div>
        <Button 
          variant="outline" 
          size="sm"
          onClick={reset}
          className="text-xs"
        >
          Reset to Default
        </Button>
      </div>
      
      {/* Violations List */}
      <ScrollArea className="max-h-64">
        <div className="p-2">
          {violations.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-6 text-uofa-green">
              <Check className="h-5 w-5" />
              <span className="text-sm font-medium">No constraint violations</span>
            </div>
          ) : (
            <div className="space-y-2">
              {violations.map((violation) => (
                <ViolationCard 
                  key={violation.id} 
                  violation={violation}
                  onWaive={() => waiveConstraint(violation.id)}
                />
              ))}
            </div>
          )}
          
          {/* Waived Constraints Note */}
          {waivedCount > 0 && (
            <>
              <Separator className="my-3" />
              <p className="text-xs text-gray-500 px-2">
                {waivedCount} constraint{waivedCount !== 1 ? 's' : ''} waived
              </p>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

interface ViolationCardProps {
  violation: ConstraintViolation;
  onWaive: () => void;
}

function ViolationCard({ violation, onWaive }: ViolationCardProps) {
  const isError = violation.type === 'error';
  
  return (
    <div
      className={cn(
        'rounded-lg p-3 text-sm',
        isError 
          ? 'bg-destructive/10 border border-destructive/20' 
          : 'bg-warning/10 border border-warning/20'
      )}
    >
      <div className="flex items-start gap-2">
        {/* Icon */}
        {isError ? (
          <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
        )}
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={cn(
            'font-medium',
            isError ? 'text-destructive' : 'text-gray-800'
          )}>
            {violation.message}
          </p>
          {violation.details && (
            <p className="text-xs text-gray-600 mt-1">
              {violation.details}
            </p>
          )}
        </div>
        
        {/* Waive Button */}
        {violation.waivable && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onWaive}
            className="text-xs h-7 px-2 text-warning hover:text-warning hover:bg-warning/20"
          >
            Waive
          </Button>
        )}
      </div>
    </div>
  );
}

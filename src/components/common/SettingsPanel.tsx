'use client';

import { Settings, RotateCcw, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useSequenceStore } from '@/lib/store/sequenceStore';

export function SettingsPanel() {
  const { 
    autoRenumber, 
    toggleAutoRenumber, 
    reset, 
    selectedDiscipline,
    placements,
    defaultPlacements
  } = useSequenceStore();
  
  const hasChanges = JSON.stringify(placements) !== JSON.stringify(defaultPlacements);
  const gapCount = placements.filter(p => p.term.type === 'gap').length;
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Settings className="h-4 w-4" />
          Options
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Auto-renumber toggle */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Auto-renumber</p>
            <p className="text-xs text-gray-500">
              Keep term numbers sequential
            </p>
          </div>
          <Button
            variant={autoRenumber ? 'default' : 'outline'}
            size="sm"
            onClick={toggleAutoRenumber}
            className={autoRenumber ? 'bg-uofa-green hover:bg-uofa-dark-green' : ''}
          >
            {autoRenumber ? 'On' : 'Off'}
          </Button>
        </div>
        
        <Separator />
        
        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-gray-50 rounded p-2">
            <p className="text-gray-500">Study Terms</p>
            <p className="font-semibold">
              {placements.filter(p => p.term.type === 'study').length}
            </p>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <p className="text-gray-500">Work Terms</p>
            <p className="font-semibold">
              {placements.filter(p => p.term.type === 'work').length}
            </p>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <p className="text-gray-500">Gap Semesters</p>
            <p className="font-semibold">{gapCount}</p>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <p className="text-gray-500">Total Terms</p>
            <p className="font-semibold">{placements.length}</p>
          </div>
        </div>
        
        <Separator />
        
        {/* Reset button */}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={reset}
          disabled={!hasChanges}
        >
          <RotateCcw className="h-3 w-3 mr-2" />
          Reset to Default
        </Button>
        
        {hasChanges && (
          <p className="text-xs text-center text-uofa-gold font-medium">
            Unsaved changes
          </p>
        )}
      </CardContent>
    </Card>
  );
}

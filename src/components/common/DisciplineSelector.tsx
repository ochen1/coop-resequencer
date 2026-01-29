'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DisciplineSequence } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';

export function DisciplineSelector() {
  const { disciplines, selectedDiscipline, selectDiscipline } = useSequenceStore();
  
  const handleSelect = (value: string) => {
    const discipline = disciplines.find(d => d.discipline === value);
    if (discipline) {
      selectDiscipline(discipline);
    }
  };
  
  return (
    <div className="flex items-center gap-2">
      <label className="text-xs font-medium text-gray-500 whitespace-nowrap">
        Discipline
      </label>
      <Select 
        value={selectedDiscipline?.discipline || ''} 
        onValueChange={handleSelect}
      >
        <SelectTrigger className="w-[320px] h-8 text-sm">
          <SelectValue placeholder="Choose a discipline..." />
        </SelectTrigger>
        <SelectContent>
          {disciplines.map((d) => (
            <SelectItem key={d.discipline} value={d.discipline}>
              {d.discipline}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

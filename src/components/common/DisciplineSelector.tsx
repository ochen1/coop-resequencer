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
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">
        Select Your Discipline
      </label>
      <Select 
        value={selectedDiscipline?.discipline || ''} 
        onValueChange={handleSelect}
      >
        <SelectTrigger className="w-full md:w-[400px]">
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

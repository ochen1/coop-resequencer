'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSequenceStore } from '@/lib/store/sequenceStore';

export function StartYearSelector() {
  const { startYear, setStartYear } = useSequenceStore();
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => currentYear - 2 + i);
  
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">
        Year Entering Discipline
      </label>
      <Select 
        value={startYear.toString()} 
        onValueChange={(v) => setStartYear(parseInt(v))}
      >
        <SelectTrigger className="w-full md:w-[160px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem key={year} value={year.toString()}>
              Fall {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

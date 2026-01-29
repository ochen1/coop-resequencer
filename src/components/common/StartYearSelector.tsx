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
    <div className="flex items-center gap-2">
      <label className="text-xs font-medium text-gray-500 whitespace-nowrap">
        Start Year
      </label>
      <Select 
        value={startYear.toString()} 
        onValueChange={(v) => setStartYear(parseInt(v))}
      >
        <SelectTrigger className="w-[120px] h-8 text-sm">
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

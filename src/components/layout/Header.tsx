'use client';

import { GraduationCap } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-uofa-green text-white">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap className="h-8 w-8 text-uofa-gold" />
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Co-op Resequencing Tool
              </h1>
              <p className="text-sm text-white/80">
                University of Alberta Engineering
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-4 text-sm">
            <a 
              href="https://www.coop.engineering.ualberta.ca" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-uofa-gold hover:text-white transition-colors"
            >
              Co-op Office
            </a>
            <a 
              href="https://calendar.ualberta.ca" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-uofa-gold hover:text-white transition-colors"
            >
              Calendar
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

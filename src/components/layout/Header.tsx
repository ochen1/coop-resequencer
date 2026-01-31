'use client';

import { GraduationCap, ExternalLink } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-uofa-green text-white">
      <div className="container mx-auto px-3 py-2 max-w-[1600px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-uofa-gold" />
            <div>
              <h1 className="text-base font-semibold tracking-tight leading-tight">
                Co-op Resequencing Tool
              </h1>
              <p className="text-xs text-white/70">
                University of Alberta Engineering
              </p>
            </div>
          </div>
           <div className="hidden md:flex items-center gap-3 text-xs">
             <a 
               href="https://www.coop.engineering.ualberta.ca" 
               target="_blank" 
               rel="noopener noreferrer"
               className="text-uofa-gold hover:text-white transition-colors flex items-center gap-1"
             >
               Co-op Office
               <ExternalLink className="h-3.5 w-3.5" />
             </a>
             <a 
               href="https://calendar.ualberta.ca/preview_entity.php?catoid=56&ent_oid=7248&returnto=17526" 
               target="_blank" 
               rel="noopener noreferrer"
               className="text-uofa-gold hover:text-white transition-colors flex items-center gap-1"
             >
               Calendar
               <ExternalLink className="h-3.5 w-3.5" />
             </a>
           </div>
        </div>
      </div>
    </header>
  );
}

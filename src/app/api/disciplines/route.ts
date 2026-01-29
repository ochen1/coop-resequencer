import { NextResponse } from 'next/server';
import defaultSequences from '@/data/default_sequences.json';
import { DisciplineSequence, DefaultSequencesData } from '@/lib/types';

// Program ID mapping for each discipline
const DISCIPLINE_PROGRAM_MAP: Record<string, string> = {
  'Chemical (CPC), (Clean Energy), (Bioprocessing)': '83881',
  'Civil & Civil (Environmental)': '83887',
  'Computer (Nanoscale System Design) (Software)': '83925',
  'Electrical': '83909',
  'Electrical (Nanoengineering)': '83911',
  'Engineering Physics & Engineering Physics (Nanoengineering)': '83931',
  'Materials': '83914',
  'Mechanical 1*': '83899',
  'Mechanical 1 (new admits from 2025)': '83899',
  'Mechanical 2*': '83906',
  'Mechanical 2 (new admits from 2025)': '83906',
  'Mechanical 3 (Biomedical)': '83907',
  'Mechanical 4*': '83899',
  'Mechatronics & Robotics': '95613',
  'Mining': '83894',
  'Petroleum': '83891'
};

export async function GET() {
  try {
    const data = defaultSequences as DefaultSequencesData;
    
    // Enrich with program IDs
    const disciplines = data.schedule_table.map((d: DisciplineSequence) => ({
      ...d,
      programId: DISCIPLINE_PROGRAM_MAP[d.discipline] || null
    }));
    
    return NextResponse.json({
      success: true,
      data: {
        info: data.document_info,
        disciplines,
        notes: data.notes
      }
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to load disciplines' },
      { status: 500 }
    );
  }
}

'use client';

import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GitBranch, ArrowRight, AlertCircle, CheckCircle2, Circle, Loader2, RefreshCw } from 'lucide-react';
import { PrerequisiteGraph, PrerequisiteNode } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { cn } from '@/lib/utils';

export function PrerequisiteChainCompact() {
  const { 
    prerequisiteGraph, 
    selectedDiscipline,
    isLoadingCourses,
    loadProgramData,
    programId
  } = useSequenceStore();
  
  if (!selectedDiscipline) return null;
  
  if (isLoadingCourses) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Loading prerequisites...</span>
      </div>
    );
  }
  
  if (!prerequisiteGraph || prerequisiteGraph.nodes.size === 0) {
    return (
      <div className="flex items-center gap-2">
        <GitBranch className="h-3.5 w-3.5 text-gray-400" />
        <span className="text-xs text-gray-500">No prerequisite data</span>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="ghost"
            size="sm"
            className="h-5 px-2 text-[10px]"
          >
            <RefreshCw className="h-2.5 w-2.5 mr-1" />
            Load
          </Button>
        )}
      </div>
    );
  }
  
  // Get courses with issues
  const coursesWithIssues = Array.from(prerequisiteGraph.nodes.values())
    .filter(n => n.status === 'conflict' || n.status === 'missing');
  
  // Get longest chains
  const longestChains = getLongestChains(prerequisiteGraph);
  
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <GitBranch className="h-3.5 w-3.5 text-uofa-green" />
        <span className="text-xs font-medium">Prerequisites</span>
        <Badge variant="outline" className="text-[10px] h-4 px-1">
          depth: {prerequisiteGraph.maxDepth}
        </Badge>
        {coursesWithIssues.length > 0 && (
          <Badge variant="destructive" className="text-[10px] h-4 px-1">
            {coursesWithIssues.length} issue{coursesWithIssues.length !== 1 ? 's' : ''}
          </Badge>
        )}
      </div>
      
      {/* Issues */}
      {coursesWithIssues.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {coursesWithIssues.map(node => (
            <span 
              key={node.courseId}
              className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-700 rounded border border-red-100"
            >
              {node.courseId}: {node.status === 'missing' ? 'not scheduled' : 'prereq conflict'}
            </span>
          ))}
        </div>
      )}
      
      {/* Chains */}
      {longestChains.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {longestChains.slice(0, 3).map(({ course, chain }) => (
            <ChainVisualization key={course.courseId} chain={chain} graph={prerequisiteGraph} />
          ))}
        </div>
      )}
    </div>
  );
}

function getLongestChains(graph: PrerequisiteGraph): { course: PrerequisiteNode; chain: string[] }[] {
  const chains: { course: PrerequisiteNode; chain: string[] }[] = [];
  
  for (const [courseId, node] of graph.nodes) {
    if (node.depth >= 2) {
      const chain = buildChain(courseId, graph);
      chains.push({ course: node, chain });
    }
  }
  
  return chains.sort((a, b) => b.course.depth - a.course.depth).slice(0, 5);
}

function ChainVisualization({ chain, graph }: { chain: string[]; graph: PrerequisiteGraph }) {
  return (
    <div className="flex items-center gap-0.5 text-[10px]">
      {chain.map((courseId, idx) => {
        const node = graph.nodes.get(courseId);
        const isLast = idx === chain.length - 1;
        
        return (
          <div key={courseId} className="flex items-center gap-0.5">
            <span className={cn(
              'px-1 py-0.5 rounded border',
              node?.status === 'conflict' && 'border-red-300 bg-red-50 text-red-700',
              node?.status === 'missing' && 'border-amber-300 bg-amber-50 text-amber-700',
              node?.status === 'scheduled' && 'border-green-300 bg-green-50 text-green-700',
              node?.status === 'completed' && 'border-gray-200 bg-gray-50 text-gray-600'
            )}>
              {courseId}
            </span>
            {!isLast && <ArrowRight className="h-2.5 w-2.5 text-gray-400" />}
          </div>
        );
      })}
    </div>
  );
}

function buildChain(courseId: string, graph: PrerequisiteGraph): string[] {
  const chain: string[] = [];
  const visited = new Set<string>();
  
  function traverse(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    
    const node = graph.nodes.get(id);
    if (!node) return;
    
    if (node.prerequisites.length > 0) {
      traverse(node.prerequisites[0]);
    }
    
    chain.push(id);
  }
  
  traverse(courseId);
  return chain;
}

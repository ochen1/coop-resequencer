'use client';

import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { GitBranch, ArrowRight, AlertCircle, CheckCircle2, Circle, Loader2, RefreshCw } from 'lucide-react';
import { PrerequisiteGraph, PrerequisiteNode, formatSemester } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { cn } from '@/lib/utils';

export function PrerequisiteGraphPanel() {
  const { 
    prerequisiteGraph, 
    selectedDiscipline,
    isLoadingCourses,
    loadProgramData,
    programId
  } = useSequenceStore();
  
  if (!selectedDiscipline) {
    return (
      <div className="text-center py-8 text-gray-500">
        <GitBranch className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Select a discipline to view prerequisites.</p>
      </div>
    );
  }
  
  if (isLoadingCourses) {
    return (
      <div className="text-center py-8">
        <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-uofa-green" />
        <p className="text-sm text-gray-500">Loading prerequisite data...</p>
      </div>
    );
  }
  
  if (!prerequisiteGraph || prerequisiteGraph.nodes.size === 0) {
    return (
      <div className="text-center py-8">
        <GitBranch className="h-8 w-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm text-gray-500 mb-3">
          {programId 
            ? 'No prerequisite data available yet.' 
            : 'No program data available for this discipline.'
          }
        </p>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Load Course Data
          </Button>
        )}
      </div>
    );
  }
  
  // Get longest chains for display
  const longestChains = getLongestChains(prerequisiteGraph);
  
  // Get courses with issues
  const coursesWithIssues = Array.from(prerequisiteGraph.nodes.values())
    .filter(n => n.status === 'conflict' || n.status === 'missing');
  
  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-uofa-green" />
          <span className="font-medium">Prerequisite Chains</span>
          <Badge variant="outline" className="text-xs">
            Max depth: {prerequisiteGraph.maxDepth}
          </Badge>
        </div>
      </div>
      
      <ScrollArea className="max-h-80">
        {/* Issues */}
        {coursesWithIssues.length > 0 && (
          <div className="mb-4">
            <h4 className="text-xs font-medium text-destructive mb-2 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              Prerequisite Issues ({coursesWithIssues.length})
            </h4>
            <div className="space-y-1">
              {coursesWithIssues.slice(0, 5).map(node => (
                <div 
                  key={node.courseId}
                  className="text-xs p-2 bg-destructive/10 rounded flex items-center gap-2"
                >
                  <span className="font-medium">{node.courseId}</span>
                  <span className="text-gray-500">-</span>
                  <span className="text-destructive">
                    {node.status === 'missing' ? 'Not scheduled' : 'Prerequisite conflict'}
                  </span>
                </div>
              ))}
              {coursesWithIssues.length > 5 && (
                <p className="text-xs text-gray-500">
                  +{coursesWithIssues.length - 5} more issues
                </p>
              )}
            </div>
          </div>
        )}
        
        {/* Longest chains */}
        <div>
          <h4 className="text-xs font-medium text-gray-600 mb-2">
            Prerequisite Chains (deepest first)
          </h4>
          <div className="space-y-3">
            {longestChains.map(({ course, chain }) => (
              <ChainVisualization 
                key={course.courseId}
                chain={chain}
                graph={prerequisiteGraph}
              />
            ))}
            
            {longestChains.length === 0 && (
              <p className="text-xs text-gray-500">
                No deep prerequisite chains detected.
              </p>
            )}
          </div>
        </div>
      </ScrollArea>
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

interface ChainVisualizationProps {
  chain: string[];
  graph: PrerequisiteGraph;
}

function ChainVisualization({ chain, graph }: ChainVisualizationProps) {
  return (
    <div className="flex items-center gap-1 flex-wrap text-xs">
      {chain.map((courseId, idx) => {
        const node = graph.nodes.get(courseId);
        const isLast = idx === chain.length - 1;
        
        return (
          <div key={courseId} className="flex items-center gap-1">
            <div className={cn(
              'px-2 py-1 rounded border flex items-center gap-1',
              node?.status === 'conflict' && 'border-destructive bg-destructive/10 text-destructive',
              node?.status === 'missing' && 'border-warning bg-warning/10 text-warning-foreground',
              node?.status === 'scheduled' && 'border-uofa-green bg-uofa-green/10 text-uofa-green',
              node?.status === 'completed' && 'border-gray-300 bg-gray-100 text-gray-600'
            )}>
              {node?.status === 'scheduled' && <CheckCircle2 className="h-3 w-3" />}
              {node?.status === 'conflict' && <AlertCircle className="h-3 w-3" />}
              {node?.status === 'missing' && <Circle className="h-3 w-3" />}
              <span className="font-medium">{courseId}</span>
              {node?.semester && (
                <span className="text-[10px] text-gray-500">
                  Y{node.semester.year}
                </span>
              )}
            </div>
            {!isLast && (
              <ArrowRight className="h-3 w-3 text-gray-400" />
            )}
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
    
    // First, traverse prerequisites
    if (node.prerequisites.length > 0) {
      // Take the first prerequisite path
      traverse(node.prerequisites[0]);
    }
    
    chain.push(id);
  }
  
  traverse(courseId);
  return chain;
}

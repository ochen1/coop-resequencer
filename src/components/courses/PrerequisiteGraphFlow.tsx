'use client';

import { useMemo, useEffect, useState } from 'react';
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Position,
  MarkerType,
  Handle,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { PrerequisiteGraph, PrerequisiteNode } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, AlertCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

// Custom node component for courses
function CourseNode({ data }: { data: { 
  label: string; 
  status: string; 
  termNumber: number | null; 
  courseName: string;
  impacted: boolean;
  impactReason?: string;
} }) {
  const statusColors = {
    scheduled: data.impacted 
      ? 'bg-orange-100 border-orange-400 text-orange-800 ring-2 ring-orange-300'
      : 'bg-green-100 border-green-400 text-green-800',
    completed: 'bg-gray-100 border-gray-300 text-gray-600',
    missing: 'bg-red-100 border-red-400 text-red-700 ring-2 ring-red-300',
    conflict: 'bg-amber-100 border-amber-400 text-amber-800 ring-2 ring-amber-300',
  };
  
  const color = statusColors[data.status as keyof typeof statusColors] || statusColors.missing;
  
  return (
    <div className={cn(
      'px-2 py-1 rounded border-2 text-[10px] font-medium min-w-[60px] text-center shadow-sm',
      color
    )}>
      <Handle type="target" position={Position.Left} className="!bg-gray-400 !w-1.5 !h-1.5" />
      <div className="font-semibold">{data.label}</div>
      {data.status === 'missing' && (
        <div className="text-[8px] text-red-600 flex items-center justify-center gap-0.5 mt-0.5">
          <AlertCircle className="h-2 w-2" />
          missing
        </div>
      )}
      {data.status === 'conflict' && (
        <div className="text-[8px] text-amber-700 mt-0.5">prereq issue</div>
      )}
      {data.impacted && data.status === 'scheduled' && (
        <div className="text-[8px] text-orange-700 flex items-center justify-center gap-0.5 mt-0.5">
          <AlertTriangle className="h-2 w-2" />
          blocked
        </div>
      )}
      <Handle type="source" position={Position.Right} className="!bg-gray-400 !w-1.5 !h-1.5" />
    </div>
  );
}

const nodeTypes = {
  course: CourseNode,
};

interface PrerequisiteGraphFlowProps {
  height?: number;
}

// Find all courses impacted by a problematic course (traverse dependents)
function findImpactedCourses(
  graph: PrerequisiteGraph, 
  problemCourseIds: Set<string>
): Map<string, string> {
  const impacted = new Map<string, string>(); // courseId -> reason
  const visited = new Set<string>();
  
  function traverse(courseId: string, reason: string) {
    if (visited.has(courseId)) return;
    visited.add(courseId);
    
    const node = graph.nodes.get(courseId);
    if (!node) return;
    
    // Mark this course as impacted
    if (!problemCourseIds.has(courseId)) {
      impacted.set(courseId, reason);
    }
    
    // Traverse all dependents (courses that require this one)
    for (const dependentId of node.dependents) {
      traverse(dependentId, reason);
    }
  }
  
  // Start traversal from each problem course
  for (const courseId of problemCourseIds) {
    const node = graph.nodes.get(courseId);
    if (node) {
      const reason = node.status === 'missing' 
        ? `${courseId} not scheduled`
        : `${courseId} has prereq conflict`;
      
      // Traverse dependents
      for (const dependentId of node.dependents) {
        traverse(dependentId, reason);
      }
    }
  }
  
  return impacted;
}

export function PrerequisiteGraphFlow({ height = 300 }: PrerequisiteGraphFlowProps) {
  // Subscribe to all relevant state individually for better reactivity
  const prerequisiteGraph = useSequenceStore(state => state.prerequisiteGraph);
  const selectedDiscipline = useSequenceStore(state => state.selectedDiscipline);
  const isLoadingCourses = useSequenceStore(state => state.isLoadingCourses);
  const loadProgramData = useSequenceStore(state => state.loadProgramData);
  const programId = useSequenceStore(state => state.programId);
  const placements = useSequenceStore(state => state.placements);
  const courseConflicts = useSequenceStore(state => state.courseConflicts);
  
  // Force re-render when placements change by tracking a version
  const [version, setVersion] = useState(0);
  
  useEffect(() => {
    setVersion(v => v + 1);
  }, [placements, prerequisiteGraph, courseConflicts]);
  
  // Build nodes and edges from prerequisite graph - recompute on every change
  const { nodes, edges, termColumns, missingCount, conflictCount, impactedCount } = useMemo(() => {
    if (!prerequisiteGraph || prerequisiteGraph.nodes.size === 0) {
      return { nodes: [], edges: [], termColumns: [], missingCount: 0, conflictCount: 0, impactedCount: 0 };
    }
    
    // First, find all problem courses
    const problemCourseIds = new Set<string>();
    for (const node of prerequisiteGraph.nodes.values()) {
      if (node.status === 'missing' || node.status === 'conflict') {
        problemCourseIds.add(node.courseId);
      }
    }
    
    // Find all impacted courses (downstream from problems)
    const impactedCourses = findImpactedCourses(prerequisiteGraph, problemCourseIds);
    
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    // Group courses by term number
    const termGroups = new Map<number, PrerequisiteNode[]>();
    const unscheduled: PrerequisiteNode[] = [];
    
    let missingCount = 0;
    let conflictCount = 0;
    
    for (const node of prerequisiteGraph.nodes.values()) {
      if (node.status === 'missing') missingCount++;
      if (node.status === 'conflict') conflictCount++;
      
      if (node.termNumber !== null) {
        if (!termGroups.has(node.termNumber)) {
          termGroups.set(node.termNumber, []);
        }
        termGroups.get(node.termNumber)!.push(node);
      } else {
        unscheduled.push(node);
      }
    }
    
    // Sort term numbers
    const sortedTerms = Array.from(termGroups.keys()).sort((a, b) => a - b);
    
    // Calculate positions
    const colWidth = 100;
    const rowHeight = 50;
    const startX = 20;
    const startY = 30;
    
    // Create term column labels
    const termColumns: string[] = [];
    
    // Position nodes by term
    sortedTerms.forEach((termNum, colIndex) => {
      termColumns.push(`S${termNum}`);
      const termNodes = termGroups.get(termNum)!;
      
      // Sort: problems first, then impacted, then OK
      termNodes.sort((a, b) => {
        const aScore = a.status === 'conflict' || a.status === 'missing' ? 0 
          : impactedCourses.has(a.courseId) ? 1 : 2;
        const bScore = b.status === 'conflict' || b.status === 'missing' ? 0 
          : impactedCourses.has(b.courseId) ? 1 : 2;
        if (aScore !== bScore) return aScore - bScore;
        return a.courseId.localeCompare(b.courseId);
      });
      
      termNodes.forEach((node, rowIndex) => {
        const isImpacted = impactedCourses.has(node.courseId);
        nodes.push({
          id: node.courseId,
          type: 'course',
          position: { 
            x: startX + colIndex * colWidth, 
            y: startY + rowIndex * rowHeight 
          },
          data: { 
            label: node.courseId,
            status: node.status,
            termNumber: node.termNumber,
            courseName: node.courseName,
            impacted: isImpacted,
            impactReason: impactedCourses.get(node.courseId)
          },
        });
      });
    });
    
    // Position unscheduled nodes in a "missing" column at the end
    if (unscheduled.length > 0) {
      termColumns.push('???');
      const colIndex = sortedTerms.length;
      
      unscheduled.forEach((node, rowIndex) => {
        nodes.push({
          id: node.courseId,
          type: 'course',
          position: { 
            x: startX + colIndex * colWidth, 
            y: startY + rowIndex * rowHeight 
          },
          data: { 
            label: node.courseId,
            status: 'missing',
            termNumber: null,
            courseName: node.courseName,
            impacted: false
          },
        });
      });
    }
    
    // Create edges for prerequisites
    for (const node of prerequisiteGraph.nodes.values()) {
      for (const prereqId of node.prerequisites) {
        if (prerequisiteGraph.nodes.has(prereqId)) {
          const prereqNode = prerequisiteGraph.nodes.get(prereqId)!;
          
          // Edge is problematic if:
          // 1. Source has issues (missing/conflict)
          // 2. Target has issues
          // 3. Either node is in the impacted chain
          // 4. Prereq timing is wrong
          const sourceHasIssue = prereqNode.status === 'missing' || prereqNode.status === 'conflict';
          const targetHasIssue = node.status === 'missing' || node.status === 'conflict';
          const sourceImpacted = impactedCourses.has(prereqId);
          const targetImpacted = impactedCourses.has(node.courseId);
          const timingIssue = prereqNode.termNumber !== null && node.termNumber !== null && prereqNode.termNumber >= node.termNumber;
          
          const isProblematic = sourceHasIssue || targetHasIssue || sourceImpacted || targetImpacted || timingIssue;
          
          edges.push({
            id: `${prereqId}-${node.courseId}`,
            source: prereqId,
            target: node.courseId,
            type: 'smoothstep',
            animated: isProblematic,
            style: { 
              stroke: isProblematic ? '#f97316' : '#9ca3af', // orange for impacted chain
              strokeWidth: isProblematic ? 2 : 1,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: isProblematic ? '#f97316' : '#9ca3af',
              width: 10,
              height: 10,
            },
          });
        }
      }
    }
    
    return { nodes, edges, termColumns, missingCount, conflictCount, impactedCount: impactedCourses.size };
  }, [prerequisiteGraph, version]);
  
  if (!selectedDiscipline) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-sm">
        Select a discipline to view prerequisites
      </div>
    );
  }
  
  if (isLoadingCourses) {
    return (
      <div className="flex items-center justify-center h-full gap-2 text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">Loading course data...</span>
      </div>
    );
  }
  
  if (!prerequisiteGraph || prerequisiteGraph.nodes.size === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2">
        <span className="text-sm text-gray-500">No prerequisite data available</span>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Load Course Data
          </Button>
        )}
      </div>
    );
  }
  
  return (
    <div className="relative" style={{ height }}>
      {/* Term column headers */}
      <div className="absolute top-0 left-0 right-0 z-10 flex px-[20px] pointer-events-none">
        {termColumns.map((term, i) => (
          <div 
            key={term} 
            className={cn(
              "w-[100px] text-center text-[10px] font-bold py-0.5",
              term === '???' ? 'text-red-600' : 'text-uofa-green'
            )}
          >
            {term}
          </div>
        ))}
      </div>
      
      {/* Issue summary */}
      {(missingCount > 0 || conflictCount > 0 || impactedCount > 0) && (
        <div className="absolute top-0 right-2 z-10 flex gap-1 text-[9px]">
          {missingCount > 0 && (
            <span className="bg-red-100 text-red-700 px-1 py-0.5 rounded">
              {missingCount} missing
            </span>
          )}
          {conflictCount > 0 && (
            <span className="bg-amber-100 text-amber-700 px-1 py-0.5 rounded">
              {conflictCount} conflicts
            </span>
          )}
          {impactedCount > 0 && (
            <span className="bg-orange-100 text-orange-700 px-1 py-0.5 rounded">
              {impactedCount} blocked
            </span>
          )}
        </div>
      )}
      
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.1 }}
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={true}
        zoomOnScroll={true}
        key={`graph-${version}-${nodes.length}-${edges.length}`}
      >
        <Background color="#f3f4f6" gap={20} />
      </ReactFlow>
      
      {/* Refresh button */}
      <Button
        onClick={() => loadProgramData()}
        variant="ghost"
        size="sm"
        className="absolute bottom-1 right-1 h-5 px-1.5 text-[9px] bg-white/80"
      >
        <RefreshCw className="h-2.5 w-2.5" />
      </Button>
    </div>
  );
}

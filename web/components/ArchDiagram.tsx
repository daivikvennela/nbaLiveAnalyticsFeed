import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import arch from "../../docs/architecture.json";

type Status = "now" | "next";

interface ArchNode {
  id: string;
  label: string;
  status: Status;
  detail: string;
}

interface ArchGroup {
  id: string;
  label: string;
  nodes: ArchNode[];
}

interface ArchEdge {
  from: string;
  to: string;
  label: string;
  status?: Status;
}

const groups = arch.groups as ArchGroup[];
const archEdges = arch.edges as ArchEdge[];

const COL_W = 280;
const COL_GAP = 72;
const NODE_H = 78;
const NODE_GAP = 14;
const HEADER = 48;
const PAD = 18;

type GroupNodeData = { label: string; height: number };
type ServiceNodeData = { label: string; detail: string; status: Status };

function GroupNode({ data }: NodeProps) {
  const d = data as GroupNodeData;
  return (
    <div className="arch-group-node" style={{ height: d.height }}>
      <div className="arch-group-label">{d.label}</div>
    </div>
  );
}

function ServiceNode({ data }: NodeProps) {
  const d = data as ServiceNodeData;
  return (
    <div className={`arch-service-node ${d.status}`} title={d.detail}>
      <Handle type="target" position={Position.Left} className="arch-handle" />
      <div className="arch-service-top">
        <span className="arch-service-title">{d.label}</span>
        <span className={`badge ${d.status}`}>{d.status}</span>
      </div>
      <p className="arch-service-detail">{d.detail}</p>
      <Handle type="source" position={Position.Right} className="arch-handle" />
      <Handle type="target" position={Position.Top} id="t" className="arch-handle" />
      <Handle type="source" position={Position.Bottom} id="b" className="arch-handle" />
    </div>
  );
}

const nodeTypes = { group: GroupNode, service: ServiceNode };

function buildGraph(): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];

  groups.forEach((group, gi) => {
    const height = HEADER + PAD + group.nodes.length * (NODE_H + NODE_GAP) - NODE_GAP + PAD;
    const gx = gi * (COL_W + COL_GAP);
    nodes.push({
      id: `g-${group.id}`,
      type: "group",
      position: { x: gx, y: 0 },
      data: { label: group.label, height },
      style: { width: COL_W, height },
      selectable: false,
      draggable: false,
    });

    group.nodes.forEach((n, ni) => {
      const x = PAD;
      const y = HEADER + PAD + ni * (NODE_H + NODE_GAP);
      nodes.push({
        id: n.id,
        type: "service",
        parentId: `g-${group.id}`,
        extent: "parent",
        position: { x, y },
        data: { label: n.label, detail: n.detail, status: n.status },
        style: { width: COL_W - PAD * 2 },
        draggable: false,
      });
    });
  });

  const edges: Edge[] = archEdges.map((e, i) => {
    const next = e.status === "next";
    return {
      id: `e-${i}`,
      source: e.from,
      target: e.to,
      label: e.label,
      type: "smoothstep",
      animated: !next,
      className: next ? "arch-edge next" : "arch-edge now",
      style: {
        stroke: next ? "rgba(155,155,163,0.45)" : "rgba(246,130,31,0.75)",
        strokeWidth: 1.5,
        strokeDasharray: next ? "5 5" : undefined,
      },
      labelStyle: {
        fill: next ? "#63636c" : "#9b9ba3",
        fontSize: 10,
        fontWeight: 600,
      },
      labelBgStyle: { fill: "#0a0a0c", fillOpacity: 0.92 },
      labelBgPadding: [4, 6] as [number, number],
      labelBgBorderRadius: 2,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: next ? "rgba(155,155,163,0.55)" : "rgba(246,130,31,0.85)",
      },
    };
  });

  return { nodes, edges };
}

export function ArchDiagram() {
  const { nodes, edges } = useMemo(() => buildGraph(), []);

  return (
    <div className="arch-flow">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.45}
        maxZoom={1.4}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnScroll
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#2a2a30" />
        <Controls showInteractive={false} className="arch-controls" />
        <MiniMap
          className="arch-minimap"
          pannable
          zoomable
          nodeColor={(n) => {
            if (n.type === "group") return "#18181c";
            const status = (n.data as ServiceNodeData | undefined)?.status;
            return status === "next" ? "#2a2a32" : "#3a2614";
          }}
          maskColor="rgba(10,10,12,0.7)"
        />
      </ReactFlow>
    </div>
  );
}

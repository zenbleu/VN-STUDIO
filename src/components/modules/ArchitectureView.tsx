import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Link2,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Star,
  AlertTriangle,
  LayoutTemplate,
} from 'lucide-react';
import type {
  ConditionOperator,
  InfoStatus,
  StoryNode,
  StoryNodeType,
  VNProject,
} from '../../types/project';
import { createId } from '../../utils/id';
import { getReachableNodeIds } from '../../utils/validation';
import { OPERATOR_LABELS } from '../../utils/conditionEval';
import {
  FieldLabel,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  StatusSelector,
  StatusText,
  TextArea,
  TextInput,
} from '../ui/Primitives';

const NODE_W = 196;
const NODE_H = 88;

const NODE_TYPE_META: Record<StoryNodeType, { label: string; lineColor: string }> = {
  prologue: { label: 'Prologue', lineColor: '#c9b3be' },
  chapter: { label: 'Chapter', lineColor: '#f2b6c6' },
  scene: { label: 'Scene', lineColor: '#d9c6cd' },
  choice: { label: 'Choice', lineColor: '#e6c88a' },
  event: { label: 'Event', lineColor: '#a8cbd4' },
  merge: { label: 'Merge', lineColor: '#9fd4b6' },
  ending: { label: 'Ending', lineColor: '#f29cb0' },
};

export function ArchitectureView({
  project,
  onChange,
  onOpenScene,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
  onOpenScene: (chapterId: string, sceneId: string) => void;
}) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    project.architecture.nodes[0]?.id ?? null,
  );
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.78);
  const [dragging, setDragging] = useState<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const reachableIds = useMemo(() => getReachableNodeIds(project), [project]);
  const unreachableCount = useMemo(
    () => project.architecture.nodes.filter((n) => !reachableIds.has(n.id)).length,
    [project.architecture.nodes, reachableIds],
  );

  const selectedNode = useMemo(
    () => project.architecture.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [project.architecture.nodes, selectedNodeId],
  );

  const canvasBounds = useMemo(() => {
    const maxX = Math.max(1200, ...project.architecture.nodes.map((n) => n.x + NODE_W + 120));
    const maxY = Math.max(540, ...project.architecture.nodes.map((n) => n.y + NODE_H + 120));
    return { width: maxX, height: maxY };
  }, [project.architecture.nodes]);

  const addNode = (type: StoryNodeType) => {
    const count = project.architecture.nodes.length;
    const base = selectedNode;
    const newNode: StoryNode = {
      id: createId('nd'),
      type,
      label: `${NODE_TYPE_META[type].label} ${count + 1}`,
      summary: '',
      x: base ? base.x + 250 : 120 + (count % 4) * 240,
      y: base ? base.y + (type === 'ending' ? 80 : 0) : 160,
      status: 'proposed',
      important: type === 'choice' || type === 'ending',
      notes: '',
    };
    onChange((prev) => ({
      ...prev,
      architecture: {
        nodes: [...prev.architecture.nodes, newNode],
        edges: base
          ? [
              ...prev.architecture.edges,
              {
                id: createId('ed'),
                fromNodeId: base.id,
                toNodeId: newNode.id,
                label: base.type === 'choice' ? 'Branch' : 'Next',
                isBranch: base.type === 'choice',
              },
            ]
          : prev.architecture.edges,
      },
    }));
    setSelectedNodeId(newNode.id);
  };

  const updateNode = (nodeId: string, patch: Partial<StoryNode>) => {
    onChange((prev) => ({
      ...prev,
      architecture: {
        ...prev.architecture,
        nodes: prev.architecture.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
      },
    }));
  };

  const deleteNode = (nodeId: string) => {
    onChange((prev) => ({
      ...prev,
      architecture: {
        nodes: prev.architecture.nodes.filter((n) => n.id !== nodeId),
        edges: prev.architecture.edges.filter((e) => e.fromNodeId !== nodeId && e.toNodeId !== nodeId),
      },
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
    if (connectFromId === nodeId) setConnectFromId(null);
  };

  const handleNodeClick = (node: StoryNode) => {
    if (connectFromId) {
      if (connectFromId !== node.id) {
        const exists = project.architecture.edges.some(
          (e) => e.fromNodeId === connectFromId && e.toNodeId === node.id,
        );
        if (!exists) {
          const fromNode = project.architecture.nodes.find((n) => n.id === connectFromId);
          onChange((prev) => ({
            ...prev,
            architecture: {
              ...prev.architecture,
              edges: [
                ...prev.architecture.edges,
                {
                  id: createId('ed'),
                  fromNodeId: connectFromId,
                  toNodeId: node.id,
                  label: fromNode?.type === 'choice' ? 'Branch' : 'Leads to',
                  isBranch: fromNode?.type === 'choice',
                },
              ],
            },
          }));
        }
      }
      setConnectFromId(null);
      setSelectedNodeId(node.id);
      return;
    }
    setSelectedNodeId(node.id);
  };

  const handlePointerDown = (e: React.PointerEvent, node: StoryNode) => {
    if (connectFromId) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedNodeId(node.id);
    setDragging({
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startClientX) / zoom;
    const dy = (e.clientY - dragging.startClientY) / zoom;
    const nx = Math.max(20, Math.round((dragging.origX + dx) / 10) * 10);
    const ny = Math.max(20, Math.round((dragging.origY + dy) / 10) * 10);
    updateNode(dragging.nodeId, { x: nx, y: ny });
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const autoLayout = () => {
    const nodes = project.architecture.nodes;
    const edges = project.architecture.edges;
    const depths = new Map<string, number>();
    const roots = nodes.filter((n) => !edges.some((e) => e.toNodeId === n.id));
    const queue = (roots.length > 0 ? roots : nodes.slice(0, 1)).map((r) => ({ id: r.id, d: 0 }));

    while (queue.length > 0) {
      const { id, d } = queue.shift()!;
      if ((depths.get(id) ?? -1) >= d && depths.has(id)) continue;
      depths.set(id, d);
      for (const e of edges.filter((ed) => ed.fromNodeId === id)) {
        if (d < 12) queue.push({ id: e.toNodeId, d: d + 1 });
      }
    }

    const colBuckets = new Map<number, StoryNode[]>();
    for (const n of nodes) {
      const col = depths.get(n.id) ?? 0;
      const list = colBuckets.get(col) ?? [];
      list.push(n);
      colBuckets.set(col, list);
    }

    const updated = nodes.map((n) => {
      const col = depths.get(n.id) ?? 0;
      const bucket = colBuckets.get(col) ?? [n];
      const row = bucket.indexOf(n);
      const offset = ((bucket.length - 1) * 130) / 2;
      return {
        ...n,
        x: 70 + col * 260,
        y: Math.max(50, Math.round(240 + row * 130 - offset)),
      };
    });

    onChange((prev) => ({
      ...prev,
      architecture: { ...prev.architecture, nodes: updated },
    }));
  };

  const syncFromScript = () => {
    const existingSceneIds = new Set(project.architecture.nodes.map((n) => n.sceneId).filter(Boolean));
    const additions: StoryNode[] = [];
    let offsetIdx = 0;
    for (const ch of project.chapters) {
      for (const sc of ch.scenes) {
        if (!existingSceneIds.has(sc.id)) {
          additions.push({
            id: createId('nd'),
            type: 'scene',
            label: `Ch ${ch.number} · ${sc.title}`,
            summary: sc.summary,
            x: 120 + offsetIdx * 240,
            y: 440,
            status: sc.status,
            important: false,
            chapterId: ch.id,
            sceneId: sc.id,
            notes: '',
          });
          offsetIdx++;
        }
      }
    }
    if (additions.length === 0) return;
    onChange((prev) => ({
      ...prev,
      architecture: {
        ...prev.architecture,
        nodes: [...prev.architecture.nodes, ...additions],
      },
    }));
  };

  const outgoingEdges = selectedNode
    ? project.architecture.edges.filter((e) => e.fromNodeId === selectedNode.id)
    : [];
  const incomingEdges = selectedNode
    ? project.architecture.edges.filter((e) => e.toNodeId === selectedNode.id)
    : [];

  return (
    <div className="flex h-full min-h-[calc(100vh-110px)] flex-col gap-5">
      <ModuleHeader
        title="Story Architecture"
        subtitle="Drag nodes to rearrange your branching outline, connect choices and merges visually, and spot disconnected paths instantly."
        actions={
          <>
            <SecondaryButton type="button" onClick={syncFromScript}>
              <LayoutTemplate className="h-3.5 w-3.5" />
              <span>Pull Missing Scenes</span>
            </SecondaryButton>
            <SecondaryButton type="button" onClick={autoLayout}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Auto-Arrange</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={() => addNode('scene')}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Node</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Compact Node Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#f2b6c6]/12 bg-[#171418] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-[#8a7f85]">Quick add:</span>
          {(['prologue', 'chapter', 'scene', 'choice', 'merge', 'ending'] as StoryNodeType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addNode(t)}
              className="cursor-pointer rounded border border-[#f2b6c6]/14 bg-[#1e1a20] px-2.5 py-1 text-xs font-medium text-[#d9ced3] transition-colors hover:border-[#f2b6c6]/45 hover:text-[#f8cfd9]"
            >
              + {NODE_TYPE_META[t].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {unreachableCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#e6c88a]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="tabular-nums">{unreachableCount} disconnected</span>
            </span>
          )}
          <div className="flex items-center gap-1 border-l border-[#f2b6c6]/12 pl-3">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
              className="cursor-pointer rounded p-1 text-[#b8adb2] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] tabular-nums text-[#b8adb2]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              className="cursor-pointer rounded p-1 text-[#b8adb2] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {connectFromId && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-[#f2b6c6]/40 bg-[#f2b6c6]/10 px-4 py-2 text-xs text-[#fdeef2]">
          <span>Select a target node on the diagram to complete the connection.</span>
          <button
            type="button"
            onClick={() => setConnectFromId(null)}
            className="cursor-pointer font-medium text-[#f2b6c6] underline underline-offset-2"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Split Diagram + Inspector */}
      <div className="grid flex-1 grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        {/* Canvas */}
        <div
          ref={canvasRef}
          className="studio-grid-bg relative min-h-[460px] overflow-auto rounded-lg border border-[#f2b6c6]/14"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div
            style={{
              width: canvasBounds.width * zoom,
              height: canvasBounds.height * zoom,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: canvasBounds.width,
                height: canvasBounds.height,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'relative',
              }}
            >
              {/* SVG Edges */}
              <svg
                width={canvasBounds.width}
                height={canvasBounds.height}
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="vn-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7" fill="none" stroke="#f2b6c6" strokeWidth="1.2" strokeOpacity="0.65" />
                  </marker>
                </defs>
                {project.architecture.edges.map((edge) => {
                  const from = project.architecture.nodes.find((n) => n.id === edge.fromNodeId);
                  const to = project.architecture.nodes.find((n) => n.id === edge.toNodeId);
                  if (!from || !to) return null;
                  const x1 = from.x + NODE_W;
                  const y1 = from.y + NODE_H / 2;
                  const x2 = to.x;
                  const y2 = to.y + NODE_H / 2;
                  const dx = Math.max(55, Math.abs(x2 - x1) * 0.45);
                  const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2 - 8;
                  const highlighted = selectedNodeId === from.id || selectedNodeId === to.id;
                  return (
                    <g key={edge.id}>
                      <path
                        d={d}
                        fill="none"
                        stroke={highlighted ? '#f2b6c6' : edge.isBranch ? '#e6c88a' : '#8a7f85'}
                        strokeOpacity={highlighted ? 0.9 : 0.48}
                        strokeWidth={highlighted ? 1.8 : 1.25}
                        strokeDasharray={edge.isBranch ? '5 4' : undefined}
                        markerEnd="url(#vn-arrow)"
                      />
                      {edge.label && (() => {
                        const short = edge.label.length > 14 ? `${edge.label.slice(0, 13)}…` : edge.label;
                        const boxW = Math.max(54, short.length * 6.2 + 16);
                        return (
                          <g transform={`translate(${mx}, ${my - 10})`}>
                            <rect
                              x={-boxW / 2}
                              y={-9}
                              width={boxW}
                              height={18}
                              rx={3}
                              fill="#141115"
                              stroke="rgba(242,182,198,0.2)"
                              strokeWidth="1"
                            />
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize="10"
                              fill={highlighted ? '#f8cfd9' : '#b8adb2'}
                              fontFamily="Manrope, sans-serif"
                            >
                              {short}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>

              {/* Draggable Nodes */}
              {project.architecture.nodes.map((node) => {
                const meta = NODE_TYPE_META[node.type];
                const isSelected = node.id === selectedNodeId;
                const isConnectSource = node.id === connectFromId;
                const isUnreachable = !reachableIds.has(node.id);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onPointerDown={(e) => handlePointerDown(e, node)}
                    onClick={() => handleNodeClick(node)}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: NODE_W,
                      minHeight: NODE_H,
                    }}
                    className={`absolute flex cursor-grab flex-col justify-between rounded-md border bg-[#1b171d] p-3 text-left transition-colors active:cursor-grabbing ${
                      isConnectSource
                        ? 'border-[#9fd4b6] bg-[#9fd4b6]/10'
                        : isSelected
                          ? 'border-[#f2b6c6] bg-[#241c23]'
                          : isUnreachable
                            ? 'border-[#e6c88a]/50'
                            : 'border-[#f2b6c6]/18 hover:border-[#f2b6c6]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span style={{ color: meta.lineColor }} className="font-medium">
                        {meta.label}
                      </span>
                      <span className="flex items-center gap-1">
                        {node.important && (
                          <Star className="h-3 w-3 text-[#e6c88a]" aria-label="Important event" />
                        )}
                        {isUnreachable && (
                          <AlertTriangle className="h-3 w-3 text-[#e6c88a]" aria-label="Unreachable path" />
                        )}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 font-display text-[13px] font-medium leading-snug text-[#f5eff1]">
                      {node.label}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8a7f85]">
                      <StatusText status={node.status} />
                      {node.endingTag && <span className="truncate">{node.endingTag}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Node Inspector */}
        <aside className="flex flex-col gap-4 rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
          {!selectedNode ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#f5eff1]">No node selected</p>
              <p className="mt-1 text-xs text-[#8a7f85]">
                Click any story node on the diagram to edit its details, connections, or linked scene.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-[#f2b6c6]/12 pb-3">
                <span className="text-xs font-medium text-[#f2b6c6]">Node Properties</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setConnectFromId(selectedNode.id)}
                    title="Connect to another node"
                    aria-label="Connect node"
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#f2b6c6]/20 px-2 py-1 text-[11px] font-medium text-[#f5eff1] hover:border-[#f2b6c6]/50"
                  >
                    <Link2 className="h-3 w-3" />
                    <span>Connect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNode(selectedNode.id)}
                    aria-label={`Delete node ${selectedNode.label}`}
                    className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="nd-label">Label</FieldLabel>
                <TextInput
                  id="nd-label"
                  value={selectedNode.label}
                  onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="nd-type">Type</FieldLabel>
                  <SelectInput
                    id="nd-type"
                    value={selectedNode.type}
                    onChange={(e) =>
                      updateNode(selectedNode.id, { type: e.target.value as StoryNodeType })
                    }
                  >
                    {(Object.keys(NODE_TYPE_META) as StoryNodeType[]).map((t) => (
                      <option key={t} value={t}>
                        {NODE_TYPE_META[t].label}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div className="flex items-end">
                  <label className="flex h-[38px] w-full cursor-pointer items-center gap-2 rounded-md border border-[#f2b6c6]/14 bg-[#141115] px-3 text-xs text-[#f5eff1]">
                    <input
                      type="checkbox"
                      checked={selectedNode.important}
                      onChange={(e) => updateNode(selectedNode.id, { important: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#f2b6c6]"
                    />
                    <span>Important</span>
                  </label>
                </div>
              </div>

              <StatusSelector
                value={selectedNode.status}
                onChange={(next: InfoStatus) => updateNode(selectedNode.id, { status: next })}
              />

              <div>
                <FieldLabel htmlFor="nd-summary">Summary</FieldLabel>
                <TextArea
                  id="nd-summary"
                  rows={3}
                  value={selectedNode.summary}
                  onChange={(e) => updateNode(selectedNode.id, { summary: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel htmlFor="nd-scene">Linked script scene</FieldLabel>
                <SelectInput
                  id="nd-scene"
                  value={selectedNode.sceneId ?? ''}
                  onChange={(e) => {
                    const sceneId = e.target.value || undefined;
                    const foundCh = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId));
                    updateNode(selectedNode.id, { sceneId, chapterId: foundCh?.id });
                  }}
                >
                  <option value="">Not linked</option>
                  {project.chapters.map((ch) => (
                    <optgroup key={ch.id} label={`Chapter ${ch.number}: ${ch.title}`}>
                      {ch.scenes.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </SelectInput>
                {selectedNode.sceneId && selectedNode.chapterId && (
                  <button
                    type="button"
                    onClick={() => onOpenScene(selectedNode.chapterId!, selectedNode.sceneId!)}
                    className="mt-1.5 cursor-pointer text-xs font-medium text-[#f2b6c6] hover:underline"
                  >
                    Open in Script Editor →
                  </button>
                )}
              </div>

              {selectedNode.type === 'ending' && (
                <div className="flex flex-col gap-3 border-t border-[#f2b6c6]/12 pt-3">
                  <div>
                    <FieldLabel htmlFor="nd-end-tag">Ending label</FieldLabel>
                    <TextInput
                      id="nd-end-tag"
                      placeholder="e.g., True Ending, Bad Ending"
                      value={selectedNode.endingTag ?? ''}
                      onChange={(e) => updateNode(selectedNode.id, { endingTag: e.target.value })}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="nd-end-var">Unlock condition variable</FieldLabel>
                    <SelectInput
                      id="nd-end-var"
                      value={selectedNode.endingCondition?.variableId ?? ''}
                      onChange={(e) => {
                        const variableId = e.target.value;
                        if (!variableId) {
                          updateNode(selectedNode.id, { endingCondition: undefined });
                        } else {
                          updateNode(selectedNode.id, {
                            endingCondition: { variableId, operator: 'gte', value: 1 },
                          });
                        }
                      }}
                    >
                      <option value="">No condition</option>
                      {project.variables.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.type})
                        </option>
                      ))}
                    </SelectInput>
                    {selectedNode.endingCondition && (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <SelectInput
                          value={selectedNode.endingCondition.operator}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              endingCondition: {
                                ...selectedNode.endingCondition!,
                                operator: e.target.value as ConditionOperator,
                              },
                            })
                          }
                        >
                          {(Object.keys(OPERATOR_LABELS) as ConditionOperator[]).map((op) => (
                            <option key={op} value={op}>
                              {OPERATOR_LABELS[op]}
                            </option>
                          ))}
                        </SelectInput>
                        <TextInput
                          value={String(selectedNode.endingCondition.value)}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              endingCondition: {
                                ...selectedNode.endingCondition!,
                                value: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Connections list */}
              <div className="border-t border-[#f2b6c6]/12 pt-3">
                <p className="mb-2 text-xs font-medium text-[#c9bec3]">
                  Outgoing connections ({outgoingEdges.length})
                </p>
                {outgoingEdges.length === 0 ? (
                  <p className="text-[11px] text-[#8a7f85]">No outgoing paths yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {outgoingEdges.map((edge) => {
                      const target = project.architecture.nodes.find((n) => n.id === edge.toNodeId);
                      return (
                        <div
                          key={edge.id}
                          className="flex flex-col gap-1.5 rounded border border-[#f2b6c6]/12 bg-[#141115] p-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-[#f5eff1]">→ {target?.label ?? 'Unknown'}</span>
                            <button
                              type="button"
                              aria-label="Remove connection"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  architecture: {
                                    ...prev.architecture,
                                    edges: prev.architecture.edges.filter((e) => e.id !== edge.id),
                                  },
                                }))
                              }
                              className="cursor-pointer text-[#8a7f85] hover:text-[#f28b96]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <TextInput
                            placeholder="Edge label"
                            value={edge.label}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                architecture: {
                                  ...prev.architecture,
                                  edges: prev.architecture.edges.map((ed) =>
                                    ed.id === edge.id ? { ...ed, label: e.target.value } : ed,
                                  ),
                                },
                              }))
                            }
                            className="py-1 text-xs"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
                {incomingEdges.length > 0 && (
                  <p className="mt-2.5 text-[11px] text-[#8a7f85]">
                    {incomingEdges.length} incoming path{incomingEdges.length > 1 ? 's' : ''} connected.
                  </p>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

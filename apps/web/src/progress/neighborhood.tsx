import { Link } from 'react-router';
import type { ProgressAtom, ProgressEdge, ProgressNeighborhood } from '@app/contracts';
import { AtomName, atomName } from '../atom-name.js';

type Props = { neighborhood: ProgressNeighborhood; onFocus: (atomId: string) => void };

function label(node: ProgressAtom): string { return atomName(node.atom); }
function skillStatus(started: boolean, mastered: boolean): string {
  if (mastered) return 'mastered';
  return started ? 'started, not mastered' : 'not started';
}
function focusStatus(state: ProgressAtom['state']): string {
  if (state === 'locked') return 'Locked - prerequisites remain unmet.';
  if (state === 'mastered') return 'Mastered - scheduled skills complete.';
  return 'Unlocked - available for study when a session offers it.';
}

function NodeButton({ node, onFocus }: { node: ProgressAtom; onFocus: Props['onFocus'] }): React.JSX.Element {
  return <button className={`map-node map-node-${node.state}`} onClick={() => onFocus(node.atom.id)} aria-label={`Focus ${label(node)}`}>
    <span lang="zh">{node.atom.form}</span>{node.atom.label === node.atom.form ? null : <span>{node.atom.label}</span>}<small>{node.state}{node.frontier ? ' - New skills available' : ''}</small>
  </button>;
}

function Occurrences({ title, edges, total, nodes, direction }: { title: string; edges: ProgressEdge[]; total: number; nodes: Map<string, ProgressAtom>; direction: 'parts' | 'builds' }): React.JSX.Element {
  return <section className="map-occurrences" role="region" aria-label={title}>
    <h3>{title} <small>({total} occurrences; {edges.length} on this page)</small></h3>
    {edges.length === 0 ? <p>No {direction === 'parts' ? 'prerequisites' : 'dependents'} on this page.</p> : <ol>
      {edges.map((edge, index) => {
        const otherId = direction === 'parts' ? edge.childId : edge.parentId;
        const other = nodes.get(otherId);
        return <li key={`${edge.parentId}:${edge.childId}:${edge.slotIndex}:${index}`}>
          <span>Slot {edge.slotIndex + 1}: </span>
          <Link to={`/atom/${encodeURIComponent(otherId)}`}>{other ? label(other) : otherId}</Link>
          <span> - {edge.layout.replace('-', ' ')}; requires {edge.requiredSkills.join(', ')}; {edge.satisfied ? 'Requirement met' : 'Requirement unmet'}</span>
        </li>;
      })}
    </ol>}
  </section>;
}

export function ProgressNeighborhoodView({ neighborhood, onFocus }: Props): React.JSX.Element {
  const { focus, nodes, parts, builds } = neighborhood;
  const byId = new Map(nodes.map((node) => [node.atom.id, node]));
  const partNodes = [...new Set(parts.items.map((edge) => edge.childId))].map((id) => byId.get(id)).filter((node): node is ProgressAtom => node !== undefined);
  const buildNodes = [...new Set(builds.items.map((edge) => edge.parentId))].map((id) => byId.get(id)).filter((node): node is ProgressAtom => node !== undefined);
  return <section className="map-focus" aria-labelledby="map-focus-title">
    <p className="eyebrow">Focused atom</p>
    <h2 id="map-focus-title"><AtomName atom={focus.atom} /></h2>
    <p>{focusStatus(focus.state)}</p>
    {focus.frontier && <><strong className="map-frontier">New skills available</strong><p className="study-note">Daily limits, backlog, and usable media still govern actual session offers.</p></>}
    <Link className="page-back-link" to={`/atom/${encodeURIComponent(focus.atom.id)}`}>Atom detail: {label(focus)}</Link>
    <div className="map-skills"><h3>Scheduled skills</h3><ul>{neighborhood.skills.map(({ skill, started, mastered }) => <li key={skill}>{skill}: {skillStatus(started, mastered)}</li>)}</ul></div>
    <div className="map-tiers" role="group" aria-label="Focused relationships">
      <div className="map-tier"><h3>Prerequisite atoms</h3><div className="map-tier-nodes">{partNodes.length ? partNodes.map((node) => <NodeButton key={node.atom.id} node={node} onFocus={onFocus} />) : <p>None on this page.</p>}</div></div>
      <svg className="map-arrow" viewBox="0 0 48 40" focusable="false" aria-hidden="true"><path d="M2 20h39m-12-12 12 12-12 12" /></svg>
      <div className="map-tier"><h3>Focus</h3><div className="map-tier-nodes"><NodeButton node={focus} onFocus={onFocus} /></div></div>
      <svg className="map-arrow" viewBox="0 0 48 40" focusable="false" aria-hidden="true"><path d="M2 20h39m-12-12 12 12-12 12" /></svg>
      <div className="map-tier"><h3>Builds into</h3><div className="map-tier-nodes">{buildNodes.length ? buildNodes.map((node) => <NodeButton key={node.atom.id} node={node} onFocus={onFocus} />) : <p>None on this page.</p>}</div></div>
    </div>
    <p className="study-note">Arrows show prerequisite to whole. Each slot appears separately below.</p>
    <Occurrences title="Prerequisites" edges={parts.items} total={parts.total} nodes={byId} direction="parts" />
    <Occurrences title="Dependents" edges={builds.items} total={builds.total} nodes={byId} direction="builds" />
  </section>;
}

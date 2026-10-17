import type { AtomSummary } from '@app/contracts';

type NamedAtom = Pick<AtomSummary, 'form' | 'label'>;

export function atomName(atom: NamedAtom): string {
  return atom.label === atom.form ? atom.form : `${atom.form} ${atom.label}`;
}

export function AtomName({ atom }: { atom: NamedAtom }): React.JSX.Element {
  return <><span lang="zh">{atom.form}</span>{atom.label === atom.form ? null : ` ${atom.label}`}</>;
}

import { ChevronRight, FileCode2, FileText, Folder, FolderOpen, Pencil } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';

interface Props {
  files: string[];
  selected?: string;
  onSelect: (file: string) => void;
  /** Accessible name of the tree. */
  label: string;
  /** Folders open at first. Folders on the way to `selected` open as needed. */
  initiallyOpen?: string[];
  /** A file shown with an edit marker. */
  editable?: string;
  editableLabel?: string;
}

interface Node {
  name: string;
  path: string;
  children?: Node[];
}

function buildTree(files: string[]): Node[] {
  const root: Node = { name: '', path: '', children: [] };
  for (const file of files) {
    let at = root;
    const parts = file.split('/');
    parts.forEach((name, i) => {
      const path = parts.slice(0, i + 1).join('/');
      let child = at.children!.find((c) => c.name === name);
      if (!child) {
        child = { name, path, children: i < parts.length - 1 ? [] : undefined };
        at.children!.push(child);
      }
      at = child;
    });
  }
  // Folders first, then files, each in name order, as editors show them.
  const sort = (node: Node) => {
    node.children?.sort((a, b) => Number(!!b.children) - Number(!!a.children) || a.name.localeCompare(b.name));
    node.children?.forEach(sort);
  };
  sort(root);
  return root.children!;
}

function parentsOf(file: string): string[] {
  const parts = file.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
}

/** A file tree with the WAI-ARIA tree view keyboard behaviour. */
export function FileTree({ files, selected, onSelect, label, initiallyOpen = [], editable, editableLabel }: Props) {
  const tree = useMemo(() => buildTree(files), [files]);
  const [open, setOpen] = useState(() => new Set([...initiallyOpen, ...(selected ? parentsOf(selected) : [])]));
  const [focused, setFocused] = useState<string | undefined>(selected);
  const host = useRef<HTMLUListElement>(null);

  // A file opened from elsewhere (a link, a tab) must be visible in the tree.
  const [seen, setSeen] = useState(selected);
  if (selected !== seen) {
    setSeen(selected);
    if (selected) {
      setOpen((prev) => new Set([...prev, ...parentsOf(selected)]));
      setFocused(selected);
    }
  }

  const visible: { node: Node; depth: number }[] = [];
  const walk = (nodes: Node[], depth: number) => {
    for (const node of nodes) {
      visible.push({ node, depth });
      if (node.children && open.has(node.path)) walk(node.children, depth + 1);
    }
  };
  walk(tree, 0);

  const current = visible.some((v) => v.node.path === focused) ? focused : visible[0]?.node.path;

  const focus = (path: string) => {
    setFocused(path);
    host.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)?.focus();
  };

  const toggle = (path: string, to?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (to ?? !next.has(path)) next.add(path);
      else next.delete(path);
      return next;
    });

  const activate = (node: Node) => {
    if (node.children) toggle(node.path);
    else onSelect(node.path);
  };

  const onKeyDown = (event: KeyboardEvent, node: Node) => {
    const at = visible.findIndex((v) => v.node.path === node.path);
    const move = (to: number) => {
      const target = visible[to];
      if (target) focus(target.node.path);
    };
    switch (event.key) {
      case 'ArrowDown':
        move(at + 1);
        break;
      case 'ArrowUp':
        move(at - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(visible.length - 1);
        break;
      case 'ArrowRight':
        if (!node.children) return;
        if (!open.has(node.path)) toggle(node.path, true);
        else move(at + 1);
        break;
      case 'ArrowLeft': {
        if (node.children && open.has(node.path)) toggle(node.path, false);
        else {
          const parent = parentsOf(node.path).at(-1);
          if (parent) focus(parent);
        }
        break;
      }
      case 'Enter':
      case ' ':
        activate(node);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const render = (nodes: Node[], depth: number) =>
    nodes.map((node) => {
      const isOpen = node.children ? open.has(node.path) : undefined;
      const Icon = node.children ? (isOpen ? FolderOpen : Folder) : node.name.endsWith('.rs') ? FileCode2 : FileText;
      return (
        <li key={node.path} role="none">
          <div
            role="treeitem"
            className="tree-item"
            data-path={node.path}
            aria-expanded={isOpen}
            aria-selected={node.children ? undefined : selected === node.path}
            aria-level={depth + 1}
            tabIndex={current === node.path ? 0 : -1}
            style={{ '--depth': depth } as React.CSSProperties}
            onClick={() => {
              setFocused(node.path);
              activate(node);
            }}
            onKeyDown={(event) => onKeyDown(event, node)}
            onFocus={() => setFocused(node.path)}
          >
            <span className="tree-twist" data-open={isOpen || undefined} aria-hidden>
              {node.children && <ChevronRight size={13} />}
            </span>
            <Icon size={14} aria-hidden className="tree-icon" />
            <span className="tree-name">{node.name}</span>
            {editable === node.path && (
              <span className="tree-badge" title={editableLabel}>
                <Pencil size={11} aria-hidden />
                <span className="sr-only">{editableLabel}</span>
              </span>
            )}
          </div>
          {node.children && isOpen && <ul role="group">{render(node.children, depth + 1)}</ul>}
        </li>
      );
    });

  return (
    <ul className="tree" role="tree" aria-label={label} ref={host}>
      {render(tree, 0)}
    </ul>
  );
}

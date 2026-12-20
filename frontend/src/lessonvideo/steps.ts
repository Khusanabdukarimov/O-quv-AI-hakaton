import type { Scene } from './types';

/** The ordered step ids of a scene (README: "Step lists"). A numeric `show` indexes this list. */
export function stepIds(scene: Scene): string[] {
  const d = scene.data ?? {};
  const n = (k: number, prefix = '') => Array.from({ length: Math.max(0, k) }, (_, i) => `${prefix}${i}`);
  switch (scene.kind) {
    case 'title':
      return ['title', 'subtitle'];
    case 'bullets':
      return (d.items ?? []).map((it: any, i: number) => it?.id ?? String(i));
    case 'definition':
      return ['term', 'text', 'keys', 'count'];
    case 'equation_steps':
      return n((d.lines ?? []).length);
    case 'table_fill':
      return (d.fills ?? []).map((f: any, i: number) => f?.id ?? String(i));
    case 'matrix':
      return matrixSteps(d);
    case 'graph':
      return (d.items ?? []).map((it: any, i: number) => it?.id ?? String(i));
    case 'lp_region':
      return [...n((d.constraints ?? []).length, 'c'), 'region', 'corners', 'z', 'iso', 'opt'];
    case 'prob_tree': {
      const depth = treeDepth(d.branches ?? []);
      return [...Array.from({ length: depth }, (_, i) => `level${i + 1}`), ...n((d.paths ?? []).length, 'path'), ...(d.total ? ['total'] : [])];
    }
    case 'counting':
      return [...n(d.r ?? 0, 'slot'), 'product', ...(d.mode === 'nCr' ? ['divide'] : []), 'result'];
    case 'worked_example':
      return ['question', ...n((d.lines ?? []).length, 'line'), 'answer'];
    case 'checkpoint':
      return ['question', 'answer', ...n((d.solution ?? []).length, 'sol')];
    case 'summary':
      return n((d.points ?? []).length);
    default:
      return [];
  }
}

export function matrixSteps(d: any): string[] {
  const A: number[][] = d.A ?? [[0]];
  switch (d.op) {
    case 'multiply': {
      const B: number[][] = d.B ?? [[0]];
      const cells: string[] = [];
      for (let i = 0; i < A.length; i++) for (let j = 0; j < (B[0]?.length ?? 0); j++) cells.push(`c${i}${j}`);
      return ['show', ...cells, 'result'];
    }
    case 'determinant':
      return ['show', 'ad', 'bc', 'result'];
    case 'inverse':
      return ['show', 'det', 'swap', 'negate', 'scale', 'result'];
    case 'cramer': {
      const vars = ['x', 'y', 'z'].slice(0, A.length);
      return ['system', 'D', ...vars.map((v) => `D${v}`), ...vars];
    }
    default:
      return ['show'];
  }
}

export function treeDepth(nodes: any[]): number {
  if (!nodes?.length) return 0;
  return 1 + Math.max(...nodes.map((c) => treeDepth(c?.children ?? [])));
}

/** Resolve a `show` value to an index in the scene's step list; -1 when it does not match. */
export function resolveShow(ids: string[], show: number | string | undefined): number {
  if (show === undefined || show === null) return -1;
  if (typeof show === 'number') return Number.isInteger(show) && show >= 0 && show < ids.length ? show : -1;
  const i = ids.indexOf(show);
  if (i >= 0) return i;
  // "3" written as a string
  if (/^\d+$/.test(show)) return resolveShow(ids, Number(show));
  return -1;
}

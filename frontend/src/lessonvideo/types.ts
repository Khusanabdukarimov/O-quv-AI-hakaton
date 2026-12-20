// The shared Lesson contract (SPEC.md). `data` shapes per kind: video/README.md.

export type SceneKind =
  | 'title' | 'bullets' | 'definition' | 'equation_steps' | 'table_fill' | 'matrix' | 'graph' | 'lp_region'
  | 'prob_tree' | 'counting' | 'worked_example' | 'checkpoint' | 'summary';

export type Beat = {
  say: string;
  show?: number | string;
  audio?: { url: string; ms: number };
};

export type Scene = {
  id: string;
  kind: SceneKind;
  beats: Beat[];
  data: any;
};

export type Lesson = {
  id: string;
  subjectId: string;
  topicId: string;
  examTask?: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  level: 'core' | 'exam' | 'deep';
  sourceRefs: { file: string; page?: number }[];
  scenes: Scene[];
};

export type Checkpoint = {
  question: string;
  tex?: string;
  answer: string | number;
  tolerance?: number;
  options?: string[];
  explain: Beat[];
  solution?: string[];
};

export type CheckpointResult = { sceneId: string; given: string; correct: boolean };

export type Progress = {
  ms: number;
  totalMs: number;
  sceneIndex: number;
  sceneId: string;
  fraction: number;
  done: boolean;
};

export type Layout = 'wide' | 'tall';

/** What a scene component gets every frame. All times are lesson-time ms (already scaled by speed). */
export type StepClock = {
  /** Highest revealed step index, -1 when none. */
  cur: number;
  /** Eased 0..1 appear progress of step k (0 = not yet, 1 = settled ~0.7 s after its beat started). */
  at: (k: number, durMs?: number) => number;
  /** Linear 0..1 progress of step k across the beat that revealed it (for slides and fills). */
  span: (k: number) => number;
  /** Duration (ms) of the beat that revealed step k (APPEAR_MS when unknown). */
  dur: (k: number) => number;
  /** Whether step k is revealed. */
  has: (k: number) => boolean;
  /** ms since the scene started. */
  local: number;
  /** Index of step k by id or number (as in beats[].show); -1 when unknown. */
  idx: (show: number | string) => number;
};

export type SceneProps<D = any> = {
  data: D;
  clock: StepClock;
  layout: Layout;
  scene: Scene;
  /** checkpoint only */
  checkpoint?: { answered?: CheckpointResult; gated: boolean; onAnswer: (given: string) => void };
};

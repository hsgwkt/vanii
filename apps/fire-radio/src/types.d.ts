type RegionType = 'none' | 'normal' | 'jigsaw';

type SupportLevel = 'max' | 'normal' | 'min';

type Settings = {
  support: SupportLevel;
  sound: number;
  bgm: number;
};

type ClearLevel = 'assisted' | 'clean';

type CompletionLevel = 'none' | 'all' | 'clean';

type StageRecord = {
  played: boolean;
  clear: ClearLevel | null;
  clears: number;
  clearDate: string | null;
  bestMs: number | null;
};

type Progress = {
  stages: Record<string, StageRecord>;
  openedAreas: string[];
  lastStage: string | null;
};

type HistoryEntry = {
  stage: string;
  seed: number;
  playedAt: string;
  clearedAt: string | null;
  assisted: boolean | null;
  elapsedMs: number | null;
  favorite?: boolean;
};

type PlayHistory = {
  entries: HistoryEntry[];
};

type StageCondition = { played: string } | { cleared: string } | { clean: string } | { clears: number };

type Spec = {
  size: number;
  regionType: RegionType;
  knight: boolean;
  colorCell: boolean;
  colorDiff: boolean;
  colorSame: boolean;
  colorSum: boolean;
  secretRank: boolean;
  secretSum: boolean;
  minCellCount: number;
  minClueCount: number;
};

type ColorCellClue = {
  kind: 'color-cell';
  idx: number;
  red: boolean;
};

type ColorDiffClue = {
  kind: 'color-diff';
  idx1: number;
  idx2: number;
};

type ColorSameClue = {
  kind: 'color-same';
  idx1: number;
  idx2: number;
};

type ColorSumClue = {
  kind: 'color-sum';
  idx: number;
  sum: number;
};

type SecretRankClue = {
  kind: 'secret-rank';
  greater: number;
  less: number;
};

type SecretSumClue = {
  kind: 'secret-sum';
  idx1: number;
  idx2: number;
  sum: number;
};

type Clue = ColorCellClue | ColorDiffClue | ColorSameClue | ColorSumClue | SecretRankClue | SecretSumClue;

// サイズとナイトは Spec のルール。regions が null でも寸法は Spec が持ち、ナイトはマスの並びから戻らない。Puzzle に写すと Spec と食い違う盤を渡せる。
type Puzzle = {
  regions: number[] | null;
  start: number[];
  completed: number[];
  clues: Clue[];
};

type PlaySuit = 1 | 2 | 3 | 4;

type PlayTool = 'erase' | PlaySuit;

type PlaySelection =
  { kind: 'suit'; suit: PlaySuit } | { kind: 'erase' } | { kind: 'cell'; index: number } | { kind: 'rank'; rank: number };

type PlayGesture = { kind: 'cell'; index: number } | { kind: 'tool'; tool: PlayTool } | { kind: 'rank'; rank: number } | { kind: 'undo' };

type PlayPhase = 'tuning' | 'failed' | 'play' | 'clear' | 'review';

type PlayGeneration = { kind: 'tuning' } | { kind: 'failed' } | { kind: 'live'; puzzle: Puzzle };

type UndoEntry =
  | { kind: 'value'; index: number; from: number; to: number }
  | { kind: 'note'; index: number; suit: number }
  | { kind: 'notes'; index: number; from: boolean[] }
  | { kind: 'secret'; suit: number; rank: number };

type Input = {
  cells: number[];
  notes: boolean[][];
  secrets: boolean[][];
  undos: UndoEntry[];
};

type SaveRecord = {
  seed: number;
  assisted: boolean;
  elapsedMs: number;
  input: Input;
};

type Saves = {
  stages: Record<string, SaveRecord>;
};

type HintMark = {
  kind: 'hint' | 'wrong';
  cell: number;
  auxCells: number[];
};

type BoardProps = {
  spec: Spec;
  puzzle: Puzzle;
  input: import('elii').Signal<Input>;
  selection: import('elii').Signal<PlaySelection | null>;
  settings: import('elii').Signal<Settings>;
  memoOn: import('elii').Signal<boolean>;
  hintMark: import('elii').Signal<HintMark | null>;
  onTap: (index: number) => void;
};

type CellProps = {
  spec: Spec;
  puzzle: Puzzle;
  input: import('elii').Signal<Input>;
  settings: import('elii').Signal<Settings>;
  onTap: (index: number) => void;
};

type BoardOverlayProps = Omit<BoardProps, 'onTap'> & {
  conflicts: import('elii').Signal<boolean[]>;
};

type CellGuideKind = 'piece' | 'mark' | 'dot';

type HintNotice = {
  kind: 'hint' | 'ok' | 'wrong';
  digit?: number;
  text: string;
};

type HintPlan = {
  index: number;
  digit: number;
  root: 'naked-single' | 'hidden-single';
  support: 'none' | 'blank' | 'clue' | 'pattern' | 'assumption';
  tier: 1 | 2 | 3 | 4;
  text: string;
  auxCells: number[];
  usedClues: number[];
};

type ShareLink = {
  stage: string;
  seed: number;
};

type PadProps = {
  spec: Spec;
  puzzle: import('elii').Signal<Puzzle>;
  input: import('elii').Signal<Input>;
  selection: import('elii').Signal<PlaySelection | null>;
  settings: import('elii').Signal<Settings>;
  memoOn: import('elii').Signal<boolean>;
  assist: boolean;
  memo: boolean;
  onUndo: () => void;
  onHint: () => void;
  onTool: (tool: PlayTool) => void;
  onMemo: () => void;
  onRank: (rank: number) => void;
};

type HelpId =
  | 'about'
  | 'basic'
  | 'assist'
  | 'memo'
  | 'size6'
  | 'jigsaw'
  | 'none'
  | 'knight'
  | 'color-cell'
  | 'color-link'
  | 'color-sum'
  | 'secret'
  | 'secret-sum'
  | 'secret-rank'
  | 'challenge';

type HelpMode = 'intro' | 'list' | 'single';

type MapStageState = 'hidden' | 'signal' | 'locked' | 'playable';

type StageArea = {
  code: string;
  label: string;
  note: string;
  entryKey: string;
  labelRow: number;
  labelCol: number;
  labelRot: number;
};

type MapLink = {
  fromKey: string;
  area: string;
  gapRow: number;
  strait?: boolean;
};

type MapStickerId =
  | 'compass'
  | 'peaks'
  | 'hills'
  | 'forest'
  | 'islands'
  | 'ripples'
  | 'iceberg'
  | 'palm'
  | 'pond'
  | 'lighthouse'
  | 'tower'
  | 'bridge'
  | 'town'
  | 'tent'
  | 'yacht'
  | 'balloon'
  | 'star-lemon'
  | 'star-red'
  | 'sparkle'
  | 'cloud'
  | 'moon'
  | 'plane'
  | 'gulls'
  | 'flag';

type MapSticker = {
  id: MapStickerId;
  area: string;
  row: number;
  col: number;
  size: number;
  rot: number;
};

type StageMapData = {
  cols: number;
  rows: number;
  areas: Record<string, StageArea>;
  links: MapLink[];
  stickers: MapSticker[];
};

type StageProfile = {
  minTier: number;
  maxTier: number;
  minUsedClues: number;
  maxAttempts: number;
  keepLiveClues: boolean;
};

type Stage = {
  key: string;
  name: string;
  subtitle: string;
  area: string;
  spec: Spec;
  specFor?: (seed: number) => Spec;
  seedFor?: () => number;
  profile: StageProfile;
  unlock: HelpId[];
  seed?: number;
  assist?: boolean;
  memo?: boolean;
  requires?: StageCondition[];
};

type StageDeal =
  | { kind: 'fixed'; seed: number; spec: Spec }
  | { kind: 'fresh'; specAt: (seed: number) => Spec }
  | { kind: 'daily'; today: () => number; specAt: (seed: number) => Spec };

type PlayChoice =
  | {
      action: 'resume';
      seed: number;
      saved: SaveRecord;
      todayClear: HistoryEntry | null;
      previewSeed: number;
    }
  | {
      action: 'review';
      seed: number;
      saved: null;
      todayClear: HistoryEntry;
      previewSeed: number;
    }
  | {
      action: 'start';
      seed: number;
      saved: null;
      todayClear: null;
      previewSeed: number;
    };

type PlayReview = {
  clearedAt: string;
  assisted: boolean;
  elapsedMs: number | null;
};

type RouteState = {
  screen: 'title' | 'play';
  stage: string;
  seed: number;
  review?: PlayReview | null;
};

type CloudCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

type ButtonProps = {
  pressed?: boolean | import('elii').Signal<boolean>;
  label?: unknown;
  disabled?: unknown;
  hidden?: unknown;
  command?: string;
  commandfor?: string;
  instant?: boolean;
  onclick?: () => void;
  children?: unknown;
};

type ToolIconName = 'undo' | 'erase' | 'memo' | 'hint';

type IconName =
  | ToolIconName
  | 'back'
  | 'again'
  | 'share'
  | 'settings'
  | 'help'
  | 'close'
  | 'prev'
  | 'next'
  | 'lock'
  | 'play'
  | 'resume'
  | 'tower'
  | 'log'
  | 'favorite';

type IconOptions = {
  border?: boolean;
  shadow?: boolean;
  sticker?: boolean;
  twoTone?: boolean;
};

type IconButtonProps = {
  icon: IconName;
  label: string;
  text?: string | import('elii').Signal<string>;
  border?: boolean;
  shadow?: boolean;
  twoTone?: boolean;
  pressed?: boolean | import('elii').Signal<boolean>;
  disabled?: unknown;
  hidden?: unknown;
  command?: string;
  commandfor?: string;
  instant?: boolean;
  onclick?: () => void;
};

type RankBarProps = {
  selection: import('elii').Signal<PlaySelection | null>;
  guided: import('elii').Signal<boolean>;
  onRank: (rank: number) => void;
};

type SuitButtonProps = {
  digit: number;
  count: import('elii').Signal<number>;
  total: number;
  candidates: import('elii').Signal<boolean[]>;
  secret: boolean;
  memo: import('elii').Signal<boolean>;
  pressed: import('elii').Signal<boolean>;
  guided: import('elii').Signal<boolean>;
  onclick: () => void;
};

type Grid = {
  rowOf: Int32Array;
  colOf: Int32Array;
  aroundCellIdxs: Int32Array[];
  knightCellIdxs: Int32Array[];
};

type DeductionRule = 'naked-single' | 'hidden-single' | 'blank-quota' | 'clue-eliminate' | 'pointing' | 'pair' | 'assume' | 'contradiction';

type ProofStep = {
  rule: DeductionRule;
  index?: number;
  digit?: number;
  clue?: number;
  cost: number;
  deps: number[];
  subProof?: ProofStep[];
  patternKind?: 'region-line' | 'line-region';
  region?: number;
  house?: 'row' | 'col' | 'region';
  houseIndex?: number;
  line?: 'row' | 'col';
  lineIndex?: number;
  cells?: number[];
  digits?: number[];
  pairKind?: 'naked' | 'hidden';
};

type Deduction = {
  index: number;
  digit: number;
  steps: number;
  assumeDepth: number;
  proof: ProofStep[];
};

type PuzzleAnalysis = {
  /** 全スートが確定したか。6×6 の空白マスは -1 のままでもよい */
  solved: boolean;
  aborted: boolean;
  steps: Deduction[];
  maxSteps: number;
  totalSteps: number;
  maxAssumeDepth: number;
};

type WebMcpToolAnnotations = {
  readOnlyHint?: boolean;
  untrustedContentHint?: boolean;
  consequentialHint?: boolean;
  debugging?: boolean;
};

type WebMcpTool = {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: WebMcpToolAnnotations;
  execute: (input: Record<string, unknown>, options: { signal: AbortSignal }) => unknown;
};

type WebMcpModelContext = {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal; exposedTo?: string[] }) => unknown;
  waitForToolsUntil?: (pending: Promise<unknown>) => void;
};

interface Document {
  readonly modelContext?: WebMcpModelContext;
}

interface ImportMeta {
  readonly env?: {
    readonly PROD?: boolean;
  };
}

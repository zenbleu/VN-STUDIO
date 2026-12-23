export type InfoStatus = 'confirmed' | 'proposed' | 'unresolved';

export type ModuleId =
  | 'dashboard'
  | 'foundation'
  | 'architecture'
  | 'story_bible'
  | 'characters'
  | 'worldbuilding'
  | 'timeline'
  | 'script'
  | 'variables'
  | 'assets'
  | 'export';

export type StoryFormat = 'linear' | 'branching' | 'episodic' | 'kinetic' | 'route-based';

export type ImportanceLevel = 'low' | 'medium' | 'high' | 'critical';

export type StoryNodeType =
  | 'prologue'
  | 'chapter'
  | 'scene'
  | 'choice'
  | 'event'
  | 'merge'
  | 'ending';

export type StoryBibleCategory =
  | 'Story rules'
  | 'Main plot'
  | 'Subplots'
  | 'Themes and motifs'
  | 'Important events'
  | 'Historical timeline'
  | 'Secrets and mysteries'
  | 'Established facts'
  | 'Unresolved questions'
  | 'Continuity restrictions';

export type WorldCategory =
  | 'Locations and places'
  | 'Buildings and establishments'
  | 'Schools and universities'
  | 'Companies and organizations'
  | 'Governments and institutions'
  | 'Communities'
  | 'Historical events'
  | 'Cultural practices'
  | 'Rules and systems';

export type VariableType = 'number' | 'boolean' | 'text';

export type ConditionOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains';

export type VariableMutationOp = 'set' | 'add' | 'subtract' | 'toggle';

export type AssetCategory = 'background' | 'sprite' | 'cg' | 'bgm' | 'sfx' | 'voice';

export type ScriptBlockType =
  // 1. Text & Dialogue
  | 'dialogue'
  | 'narration'
  | 'monologue'
  | 'system_message'
  // 2. Visual & Audio
  | 'background'
  | 'show_sprite'
  | 'sprite_expression'
  | 'sprite_position'
  | 'sprite_movement'
  | 'hide_sprite'
  | 'cg'
  | 'play_bgm'
  | 'stop_bgm'
  | 'play_sfx'
  | 'voice'
  | 'screen_effect'
  // 3. Story Control
  | 'choice'
  | 'conditional'
  | 'set_variable'
  | 'check_variable'
  | 'jump_scene'
  | 'call_scene'
  | 'return'
  | 'wait'
  | 'transition'
  | 'ending'
  // 4. Special Events
  | 'important_event'
  | 'relationship_change'
  | 'achievement'
  | 'unlock_cg'
  | 'unlock_memory'
  | 'chapter_complete'
  | 'custom_event';

export interface ProjectMetadata {
  id: string;
  schemaVersion: string;
  title: string;
  subtitle: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  lastBackupAt: string | null;
  archived: boolean;
  templateId: string;
  settings: {
    autosaveEnabled: boolean;
    defaultSpeakerColor: string;
    aspectRatio: '16:9' | '4:3' | '21:9';
    targetEngine: 'vn-studio-json' | 'renpy-prep' | 'unity-prep';
    showDeveloperNotesInPreview: boolean;
  };
}

export interface UnresolvedIdea {
  id: string;
  title: string;
  note: string;
  status: InfoStatus;
  relatedChapterId?: string;
}

export interface StoryFoundation {
  alternativeTitle: string;
  genre: string;
  subgenre: string;
  themes: string[];
  targetAudience: string;
  storyFormat: StoryFormat;
  estimatedChapters: number;
  premise: {
    whatHappened: string;
    whoIsInvolved: string;
    whatTheyWant: string;
    mainConflict: string;
    stakes: string;
    possibleResolution: string;
  };
  unresolvedIdeas: UnresolvedIdea[];
}

export interface StoryNode {
  id: string;
  type: StoryNodeType;
  label: string;
  summary: string;
  x: number;
  y: number;
  status: InfoStatus;
  important: boolean;
  chapterId?: string;
  sceneId?: string;
  endingTag?: string;
  endingCondition?: ConditionExpression;
  notes: string;
}

export interface StoryEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  label: string;
  isBranch?: boolean;
}

export interface StoryBibleEntry {
  id: string;
  code: string;
  title: string;
  category: StoryBibleCategory;
  status: InfoStatus;
  importance: ImportanceLevel;
  description: string;
  knownByCharacterIds: string[];
  unknownByCharacterIds: string[];
  relatedCharacterIds: string[];
  relatedChapterId?: string;
  relatedSceneId?: string;
  notes: string;
}

export interface KnowledgeRecord {
  id: string;
  characterId: string;
  subject: string;
  knows: string;
  doesNotKnow: string;
  believes: string;
  misunderstands: string;
  discoveredInChapterId?: string;
  discoveredInSceneId?: string;
  howDiscovered: string;
  status: InfoStatus;
}

export interface CharacterRelationship {
  id: string;
  fromCharacterId: string;
  toCharacterId: string;
  type: string;
  currentStatus: string;
  sharedHistory: string;
  conflicts: string;
  development: string;
  affinity: number; // -100 to 100
  status: InfoStatus;
}

export interface CharacterProfile {
  id: string;
  fullName: string;
  nickname: string;
  age: string;
  gender: string;
  pronouns: string;
  occupation: string;
  role: string;
  accentColor: string;
  appearance: string;
  personality: string;
  background: {
    family: string;
    education: string;
    residence: string;
    personalHistory: string;
    motivations: string;
    goals: string;
    fears: string;
    secrets: string;
  };
  expressions: string[];
  status: InfoStatus;
  notes: string;
}

export interface WorldEntry {
  id: string;
  name: string;
  category: WorldCategory;
  locationType: string;
  addressOrPosition: string;
  description: string;
  associatedCharacterIds: string[];
  relatedSceneIds: string[];
  importantInfo: string;
  firstAppearanceSceneId?: string;
  status: InfoStatus;
  notes: string;
}

export interface TimelineEvent {
  id: string;
  storyDate: string;
  sortOrder: number;
  era: 'past' | 'present' | 'future';
  title: string;
  description: string;
  consequences: string;
  chapterId?: string;
  sceneId?: string;
  characterIds: string[];
  status: InfoStatus;
  important: boolean;
}

export interface StoryVariable {
  id: string;
  name: string;
  type: VariableType;
  initialValue: string | number | boolean;
  description: string;
}

export interface ConditionExpression {
  variableId: string;
  operator: ConditionOperator;
  value: string | number | boolean;
}

export interface VariableMutation {
  variableId: string;
  operation: VariableMutationOp;
  value: string | number | boolean;
}

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  fileName: string;
  mimeType: string;
  dataUrl?: string; // stored offline inside IndexedDB
  tags: string[];
  characterId?: string;
  expression?: string;
  description: string;
  gradientPreset?: string; // tasteful fallback visual preset
}

export interface ChoiceOption {
  id: string;
  text: string;
  branchId: string;
  destinationChapterId?: string;
  destinationSceneId?: string;
  variableChanges: VariableMutation[];
  condition?: ConditionExpression;
  notes: string;
}

export interface ScriptBlock {
  id: string;
  type: ScriptBlockType;
  // Common optional settings
  characterId?: string;
  text?: string;
  expression?: string;
  position?: 'left' | 'center-left' | 'center' | 'center-right' | 'right' | 'offscreen';
  movement?: 'enter-left' | 'enter-right' | 'slide-left' | 'slide-right' | 'hop' | 'shake' | 'fade-in' | 'fade-out';
  assetId?: string;
  audioVolume?: number;
  loop?: boolean;
  effectType?: 'fade-black' | 'fade-white' | 'shake' | 'flash' | 'zoom' | 'blur' | 'rain';
  durationMs?: number;
  transitionType?: 'cut' | 'crossfade' | 'dissolve' | 'wipe-left' | 'fade-black';
  // Choice
  choicePrompt?: string;
  choices?: ChoiceOption[];
  mergeChapterId?: string;
  mergeSceneId?: string;
  // Conditionals & Variables
  condition?: ConditionExpression;
  thenSceneId?: string;
  thenText?: string;
  elseSceneId?: string;
  elseText?: string;
  mutation?: VariableMutation;
  // Navigation
  targetChapterId?: string;
  targetSceneId?: string;
  // Endings & Special
  endingTitle?: string;
  endingType?: 'true' | 'good' | 'neutral' | 'bad' | 'secret';
  eventTitle?: string;
  eventSummary?: string;
  relationshipTargetId?: string;
  relationshipDelta?: number;
  achievementTitle?: string;
  memoryTitle?: string;
  customTag?: string;
  // Optional metadata across all blocks
  flaggedImportant?: boolean;
  attachedCondition?: ConditionExpression;
  notes?: string;
  status?: InfoStatus;
}

export interface ScriptScene {
  id: string;
  title: string;
  summary: string;
  locationId?: string;
  status: InfoStatus;
  completed: boolean;
  isEntryScene?: boolean;
  blocks: ScriptBlock[];
  notes: string;
}

export interface ScriptChapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  status: InfoStatus;
  scenes: ScriptScene[];
}

export interface VNProject {
  metadata: ProjectMetadata;
  foundation: StoryFoundation;
  architecture: {
    nodes: StoryNode[];
    edges: StoryEdge[];
  };
  storyBible: StoryBibleEntry[];
  characters: {
    profiles: CharacterProfile[];
    relationships: CharacterRelationship[];
    knowledgeRecords: KnowledgeRecord[];
  };
  worldbuilding: WorldEntry[];
  timeline: TimelineEvent[];
  variables: StoryVariable[];
  assets: AssetItem[];
  chapters: ScriptChapter[];
}

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  rule:
    | 'missing_character'
    | 'missing_background'
    | 'missing_sprite'
    | 'missing_audio'
    | 'choice_no_destination'
    | 'branch_dead_end'
    | 'uninitialized_variable'
    | 'unreachable_scene'
    | 'unreachable_node'
    | 'missing_ending_condition'
    | 'duplicate_id'
    | 'continuity_knowledge';
  severity: ValidationSeverity;
  title: string;
  detail: string;
  targetModule: ModuleId;
  targetChapterId?: string;
  targetSceneId?: string;
  targetBlockId?: string;
  targetNodeId?: string;
}

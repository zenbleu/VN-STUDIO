import type { ScriptBlock, ScriptBlockType, VNProject } from '../types/project';
import { createId } from './id';

export type BlockCategory =
  | 'Text & Dialogue'
  | 'Visual & Audio'
  | 'Story Control'
  | 'Special Events';

export interface BlockDefinition {
  type: ScriptBlockType;
  label: string;
  category: BlockCategory;
  shortDesc: string;
  accentHex: string;
}

export const BLOCK_CATEGORIES: BlockCategory[] = [
  'Text & Dialogue',
  'Visual & Audio',
  'Story Control',
  'Special Events',
];

export const BLOCK_CATALOG: BlockDefinition[] = [
  // 1. Text & Dialogue
  {
    type: 'dialogue',
    label: 'Dialogue',
    category: 'Text & Dialogue',
    shortDesc: 'A character speaks on screen.',
    accentHex: '#f2b6c6',
  },
  {
    type: 'narration',
    label: 'Narration',
    category: 'Text & Dialogue',
    shortDesc: 'Describe actions, mood, or setting.',
    accentHex: '#cbbec3',
  },
  {
    type: 'monologue',
    label: 'Internal Monologue',
    category: 'Text & Dialogue',
    shortDesc: 'A character’s private inner thoughts.',
    accentHex: '#d8b4c8',
  },
  {
    type: 'system_message',
    label: 'System Message',
    category: 'Text & Dialogue',
    shortDesc: 'Notifications, texts, or interface alerts.',
    accentHex: '#b4c9d8',
  },

  // 2. Visual & Audio
  {
    type: 'background',
    label: 'Background',
    category: 'Visual & Audio',
    shortDesc: 'Change the active scene backdrop.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'show_sprite',
    label: 'Character Sprite',
    category: 'Visual & Audio',
    shortDesc: 'Display a character sprite on stage.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'sprite_expression',
    label: 'Sprite Expression',
    category: 'Visual & Audio',
    shortDesc: 'Switch a character’s facial expression.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'sprite_position',
    label: 'Sprite Position',
    category: 'Visual & Audio',
    shortDesc: 'Change where a character stands.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'sprite_movement',
    label: 'Sprite Movement',
    category: 'Visual & Audio',
    shortDesc: 'Animate entrance, slide, hop, or shake.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'hide_sprite',
    label: 'Hide Sprite',
    category: 'Visual & Audio',
    shortDesc: 'Remove a character from the stage.',
    accentHex: '#92aab2',
  },
  {
    type: 'cg',
    label: 'CG / Illustration',
    category: 'Visual & Audio',
    shortDesc: 'Display special fullscreen story artwork.',
    accentHex: '#a8cbd4',
  },
  {
    type: 'play_bgm',
    label: 'Play BGM',
    category: 'Visual & Audio',
    shortDesc: 'Start or crossfade background music.',
    accentHex: '#b7b4e0',
  },
  {
    type: 'stop_bgm',
    label: 'Stop BGM',
    category: 'Visual & Audio',
    shortDesc: 'Fade out and stop background music.',
    accentHex: '#9c9ab8',
  },
  {
    type: 'play_sfx',
    label: 'Play SFX',
    category: 'Visual & Audio',
    shortDesc: 'Trigger a one-shot sound effect.',
    accentHex: '#b7b4e0',
  },
  {
    type: 'voice',
    label: 'Voice',
    category: 'Visual & Audio',
    shortDesc: 'Play a voiced dialogue clip.',
    accentHex: '#b7b4e0',
  },
  {
    type: 'screen_effect',
    label: 'Screen Effect',
    category: 'Visual & Audio',
    shortDesc: 'Fade, shake, flash, blur, or rain.',
    accentHex: '#a8cbd4',
  },

  // 3. Story Control
  {
    type: 'choice',
    label: 'Choice',
    category: 'Story Control',
    shortDesc: 'Present branching decisions to the player.',
    accentHex: '#e6c88a',
  },
  {
    type: 'conditional',
    label: 'Conditional',
    category: 'Story Control',
    shortDesc: 'Branch based on a variable rule (IF / ELSE).',
    accentHex: '#e6c88a',
  },
  {
    type: 'set_variable',
    label: 'Set Variable',
    category: 'Story Control',
    shortDesc: 'Change, increment, or toggle a variable.',
    accentHex: '#e6c88a',
  },
  {
    type: 'check_variable',
    label: 'Check Variable',
    category: 'Story Control',
    shortDesc: 'Evaluate a variable before continuing.',
    accentHex: '#e6c88a',
  },
  {
    type: 'jump_scene',
    label: 'Jump to Scene',
    category: 'Story Control',
    shortDesc: 'Move playback directly to another scene.',
    accentHex: '#e6c88a',
  },
  {
    type: 'call_scene',
    label: 'Call Scene',
    category: 'Story Control',
    shortDesc: 'Run another scene, then return here.',
    accentHex: '#e6c88a',
  },
  {
    type: 'return',
    label: 'Return',
    category: 'Story Control',
    shortDesc: 'Return from a previously called scene.',
    accentHex: '#ccb68a',
  },
  {
    type: 'wait',
    label: 'Wait / Pause',
    category: 'Story Control',
    shortDesc: 'Hold script progression for dramatic beat.',
    accentHex: '#ccb68a',
  },
  {
    type: 'transition',
    label: 'Transition',
    category: 'Story Control',
    shortDesc: 'Visual transition between scenes.',
    accentHex: '#e6c88a',
  },
  {
    type: 'ending',
    label: 'Ending',
    category: 'Story Control',
    shortDesc: 'Trigger a named story ending.',
    accentHex: '#f29cb0',
  },

  // 4. Special Events
  {
    type: 'important_event',
    label: 'Important Event',
    category: 'Special Events',
    shortDesc: 'Flag a major plot reveal or milestone.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'relationship_change',
    label: 'Relationship Change',
    category: 'Special Events',
    shortDesc: 'Record a shift between two characters.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'achievement',
    label: 'Achievement',
    category: 'Special Events',
    shortDesc: 'Unlock a player achievement.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'unlock_cg',
    label: 'Unlock CG',
    category: 'Special Events',
    shortDesc: 'Add artwork to the player gallery.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'unlock_memory',
    label: 'Unlock Memory',
    category: 'Special Events',
    shortDesc: 'Unlock a story memory record.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'chapter_complete',
    label: 'Chapter Complete',
    category: 'Special Events',
    shortDesc: 'Mark completion of the current chapter.',
    accentHex: '#9fd4b6',
  },
  {
    type: 'custom_event',
    label: 'Custom Event',
    category: 'Special Events',
    shortDesc: 'Store a custom game engine trigger.',
    accentHex: '#9fd4b6',
  },
];

export const BLOCK_CATALOG_MAP = new Map<ScriptBlockType, BlockDefinition>(
  BLOCK_CATALOG.map((def) => [def.type, def]),
);

export function getBlockDefinition(type: ScriptBlockType): BlockDefinition {
  return (
    BLOCK_CATALOG_MAP.get(type) ?? {
      type,
      label: type,
      category: 'Special Events',
      shortDesc: 'Custom script action.',
      accentHex: '#b8adb2',
    }
  );
}

export function createDefaultBlock(type: ScriptBlockType, project: VNProject): ScriptBlock {
  const firstChar = project.characters.profiles[0]?.id;
  const firstBg = project.assets.find((a) => a.category === 'background')?.id;
  const firstSprite = project.assets.find((a) => a.category === 'sprite')?.id;
  const firstCg = project.assets.find((a) => a.category === 'cg')?.id;
  const firstBgm = project.assets.find((a) => a.category === 'bgm')?.id;
  const firstSfx = project.assets.find((a) => a.category === 'sfx')?.id;
  const firstVoice = project.assets.find((a) => a.category === 'voice')?.id;
  const firstVar = project.variables[0]?.id;
  const firstChapter = project.chapters[0]?.id;
  const firstScene = project.chapters[0]?.scenes[0]?.id;

  const base: ScriptBlock = {
    id: createId('blk'),
    type,
    status: 'confirmed',
    notes: '',
  };

  switch (type) {
    case 'dialogue':
      return {
        ...base,
        characterId: firstChar,
        text: '',
        expression: 'Neutral',
        position: 'center',
      };
    case 'narration':
      return { ...base, text: '' };
    case 'monologue':
      return { ...base, characterId: firstChar, text: '' };
    case 'system_message':
      return { ...base, text: '[New message received]' };
    case 'background':
      return { ...base, assetId: firstBg, transitionType: 'crossfade', durationMs: 600 };
    case 'show_sprite':
      return {
        ...base,
        characterId: firstChar,
        assetId: firstSprite,
        expression: 'Neutral',
        position: 'center',
      };
    case 'sprite_expression':
      return { ...base, characterId: firstChar, expression: 'Surprised' };
    case 'sprite_position':
      return { ...base, characterId: firstChar, position: 'left' };
    case 'sprite_movement':
      return { ...base, characterId: firstChar, movement: 'slide-right', durationMs: 400 };
    case 'hide_sprite':
      return { ...base, characterId: firstChar, transitionType: 'dissolve' };
    case 'cg':
      return { ...base, assetId: firstCg, transitionType: 'fade-black', durationMs: 800 };
    case 'play_bgm':
      return { ...base, assetId: firstBgm, audioVolume: 0.7, loop: true };
    case 'stop_bgm':
      return { ...base, durationMs: 1000 };
    case 'play_sfx':
      return { ...base, assetId: firstSfx, audioVolume: 0.9, loop: false };
    case 'voice':
      return { ...base, characterId: firstChar, assetId: firstVoice, audioVolume: 1 };
    case 'screen_effect':
      return { ...base, effectType: 'fade-black', durationMs: 500 };
    case 'choice':
      return {
        ...base,
        choicePrompt: 'What should happen next?',
        choices: [
          {
            id: createId('opt'),
            text: 'Option A',
            branchId: 'branch_a',
            destinationChapterId: firstChapter,
            destinationSceneId: firstScene,
            variableChanges: [],
            notes: '',
          },
          {
            id: createId('opt'),
            text: 'Option B',
            branchId: 'branch_b',
            destinationChapterId: firstChapter,
            destinationSceneId: firstScene,
            variableChanges: [],
            notes: '',
          },
        ],
      };
    case 'conditional':
    case 'check_variable':
      return {
        ...base,
        condition: firstVar
          ? { variableId: firstVar, operator: 'gte', value: 1 }
          : undefined,
        thenText: 'Condition met.',
        elseText: 'Condition not met.',
      };
    case 'set_variable':
      return {
        ...base,
        mutation: firstVar
          ? { variableId: firstVar, operation: 'add', value: 1 }
          : undefined,
      };
    case 'jump_scene':
    case 'call_scene':
      return {
        ...base,
        targetChapterId: firstChapter,
        targetSceneId: firstScene,
      };
    case 'return':
      return base;
    case 'wait':
      return { ...base, durationMs: 800 };
    case 'transition':
      return { ...base, transitionType: 'dissolve', durationMs: 650 };
    case 'ending':
      return {
        ...base,
        endingTitle: 'New Ending',
        endingType: 'good',
        text: 'Ending reached.',
      };
    case 'important_event':
      return {
        ...base,
        eventTitle: 'Key Turning Point',
        eventSummary: '',
        flaggedImportant: true,
      };
    case 'relationship_change':
      return {
        ...base,
        characterId: project.characters.profiles[0]?.id,
        relationshipTargetId: project.characters.profiles[1]?.id ?? project.characters.profiles[0]?.id,
        relationshipDelta: 1,
        text: 'Trust deepens between them.',
      };
    case 'achievement':
      return { ...base, achievementTitle: 'New Achievement', text: '' };
    case 'unlock_cg':
      return { ...base, assetId: firstCg };
    case 'unlock_memory':
      return { ...base, memoryTitle: 'Shared Memory', text: '' };
    case 'chapter_complete':
      return { ...base, text: 'Chapter complete.' };
    case 'custom_event':
      return { ...base, customTag: 'custom_trigger', text: '' };
    default:
      return base;
  }
}

export function summarizeBlock(block: ScriptBlock, project: VNProject): string {
  const getCharName = (id?: string) =>
    project.characters.profiles.find((c) => c.id === id)?.fullName ?? 'Unassigned character';
  const getAssetName = (id?: string) =>
    project.assets.find((a) => a.id === id)?.name ?? 'No asset selected';
  const getVarName = (id?: string) =>
    project.variables.find((v) => v.id === id)?.name ?? 'No variable';
  const getSceneLabel = (sceneId?: string) => {
    for (const ch of project.chapters) {
      const sc = ch.scenes.find((s) => s.id === sceneId);
      if (sc) return `Ch ${ch.number} · ${sc.title}`;
    }
    return 'No destination';
  };

  switch (block.type) {
    case 'dialogue':
    case 'monologue':
      return block.text?.trim() || `Empty line for ${getCharName(block.characterId)}`;
    case 'narration':
    case 'system_message':
      return block.text?.trim() || 'Empty text block';
    case 'background':
    case 'cg':
    case 'play_bgm':
    case 'play_sfx':
    case 'unlock_cg':
      return getAssetName(block.assetId);
    case 'stop_bgm':
      return `Fade out over ${block.durationMs ?? 1000}ms`;
    case 'show_sprite':
      return `${getCharName(block.characterId)} · ${block.expression ?? 'Neutral'} (${block.position ?? 'center'})`;
    case 'sprite_expression':
      return `${getCharName(block.characterId)} → ${block.expression ?? 'Neutral'}`;
    case 'sprite_position':
      return `${getCharName(block.characterId)} → ${block.position ?? 'center'}`;
    case 'sprite_movement':
      return `${getCharName(block.characterId)} · ${block.movement ?? 'slide-right'}`;
    case 'hide_sprite':
      return `Hide ${getCharName(block.characterId)}`;
    case 'voice':
      return `${getCharName(block.characterId)} · ${getAssetName(block.assetId)}`;
    case 'screen_effect':
      return `${block.effectType ?? 'fade-black'} (${block.durationMs ?? 500}ms)`;
    case 'choice':
      return `${block.choicePrompt || 'Decision'} · ${block.choices?.length ?? 0} options`;
    case 'conditional':
    case 'check_variable':
      return block.condition
        ? `IF ${getVarName(block.condition.variableId)} ${block.condition.operator} ${String(block.condition.value)}`
        : 'Condition not configured';
    case 'set_variable':
      return block.mutation
        ? `${getVarName(block.mutation.variableId)} ${block.mutation.operation} ${String(block.mutation.value)}`
        : 'No variable selected';
    case 'jump_scene':
    case 'call_scene':
      return getSceneLabel(block.targetSceneId);
    case 'return':
      return 'Return to caller scene';
    case 'wait':
      return `Pause ${block.durationMs ?? 800}ms`;
    case 'transition':
      return `${block.transitionType ?? 'dissolve'} (${block.durationMs ?? 650}ms)`;
    case 'ending':
      return `${block.endingTitle || 'Untitled Ending'} (${block.endingType ?? 'neutral'})`;
    case 'important_event':
      return block.eventTitle || 'Major story event';
    case 'relationship_change': {
      const delta = block.relationshipDelta ?? 0;
      return `${getCharName(block.characterId)} → ${getCharName(block.relationshipTargetId)} (${delta >= 0 ? `+${delta}` : delta})`;
    }
    case 'achievement':
      return block.achievementTitle || 'Achievement unlock';
    case 'unlock_memory':
      return block.memoryTitle || 'Story memory';
    case 'chapter_complete':
      return block.text || 'End of chapter';
    case 'custom_event':
      return `${block.customTag || 'event'}${block.text ? ` · ${block.text}` : ''}`;
    default:
      return block.text || '';
  }
}

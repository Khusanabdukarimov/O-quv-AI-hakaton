// OquvAI: only the scene kinds the AI video maker uses (copied from Data365-Oqish video/src/scenes).
import type { ComponentType } from 'react';
import type { SceneProps } from '../types';
import { TitleScene } from './title';
import { BulletsScene } from './bullets';
import { DefinitionScene } from './definition';
import { CheckpointScene } from './checkpoint';
import { SummaryScene } from './summary';

export const SCENES: Record<string, ComponentType<SceneProps>> = {
  title: TitleScene,
  bullets: BulletsScene,
  definition: DefinitionScene,
  checkpoint: CheckpointScene,
  summary: SummaryScene,
};

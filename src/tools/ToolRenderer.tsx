import React from 'react';
import { ToolId } from '../types/app';
import { TimersTool } from './TimersTool';
import { AlarmsTool } from './AlarmsTool';
import { InitiativeTool } from './InitiativeTool';
import { DiceTool } from './DiceTool';
import { SpellsTool } from './SpellsTool';
import { ClassesTool } from './ClassesTool';
import { RacesTool } from './RacesTool';
import { FeatsTool } from './FeatsTool';
import { BackgroundsTool } from './BackgroundsTool';
import { BestiaryTool } from './BestiaryTool';
import { BasicShopTool } from './BasicShopTool';
import { MagicShopTool } from './MagicShopTool';
import { WeaponsTool } from './WeaponsTool';
import { ArmorTool } from './ArmorTool';
import { GeneratorsTool } from './GeneratorsTool';
import { NotesTool } from './NotesTool';
import { MulticlassTool } from './MulticlassTool';
import { RulesTool } from './RulesTool';
import { VaultTool } from './VaultTool';
import { CameraTool } from './CameraTool';
import { QrGeneratorTool } from './QrGeneratorTool';
import { CustomContentTool } from './CustomContentTool';

export const ToolRenderer: React.FC<{ toolId: ToolId; compact?: boolean }> = ({
  toolId,
  compact,
}) => {
  switch (toolId) {
    case 'timers':
      return <TimersTool compact={compact} />;
    case 'alarms':
      return <AlarmsTool />;
    case 'initiative':
      return <InitiativeTool />;
    case 'dice':
      return <DiceTool />;
    case 'spells':
      return <SpellsTool />;
    case 'classes':
      return <ClassesTool />;
    case 'races':
      return <RacesTool />;
    case 'feats':
      return <FeatsTool />;
    case 'backgrounds':
      return <BackgroundsTool />;
    case 'bestiary':
      return <BestiaryTool />;
    case 'basic-shop':
      return <BasicShopTool />;
    case 'magic-shop':
      return <MagicShopTool />;
    case 'weapons':
      return <WeaponsTool />;
    case 'armor':
      return <ArmorTool />;
    case 'generators':
      return <GeneratorsTool />;
    case 'notes':
      return <NotesTool />;
    case 'multiclass':
      return <MulticlassTool />;
    case 'rules':
      return <RulesTool />;
    case 'vault':
      return <VaultTool />;
    case 'camera':
      return <CameraTool />;
    case 'qr-generator':
      return <QrGeneratorTool />;
    case 'custom-content':
      return <CustomContentTool />;
    default:
      return null;
  }
};

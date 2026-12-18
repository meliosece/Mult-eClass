import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import App from '../App';
import { dataLoader } from '../services/dataLoader';
import { Spell } from '../types/dnd';
import { decodeQrPayload, encodeCustomObjectToQr } from '../services/qrCodec';

const SAMPLE_SPELLS: Spell[] = [
  {
    id: 'fireball',
    name: 'Fireball',
    level: 3,
    school: 'Evocation',
    castingTime: '1 action',
    range: '150 feet',
    components: 'V, S, M (a tiny ball of bat guano and sulfur)',
    duration: 'Instantaneous',
    ritual: false,
    concentration: false,
    classes: ['Sorcerer', 'Wizard'],
    source: 'PHB',
    description:
      'Each creature in a 20-foot-radius sphere must make a Dexterity saving throw. A target takes 8d6 fire damage on a failed save.',
  },
  {
    id: 'hellish-rebuke',
    name: 'Hellish Rebuke',
    level: 1,
    school: 'Evocation',
    castingTime: '1 reaction, which you take in response to being damaged',
    range: '60 feet',
    components: 'V, S',
    duration: 'Instantaneous',
    ritual: false,
    concentration: false,
    classes: ['Warlock'],
    source: 'PHB',
    description:
      'The creature must make a Dexterity saving throw. It takes 2d10 fire damage on a failed save.',
  },
  {
    id: 'healing-word',
    name: 'Healing Word',
    level: 1,
    school: 'Evocation',
    castingTime: '1 bonus action',
    range: '60 feet',
    components: 'V',
    duration: 'Instantaneous',
    ritual: false,
    concentration: false,
    classes: ['Bard', 'Cleric', 'Druid'],
    source: 'PHB',
    description: 'A creature of your choice regains hit points equal to 1d4 + your spellcasting ability modifier.',
  },
  {
    id: 'minor-illusion',
    name: 'Minor Illusion',
    level: 0,
    school: 'Illusion',
    castingTime: '1 action',
    range: '30 feet',
    components: 'S, M (a bit of fleece)',
    duration: '1 minute',
    ritual: false,
    concentration: false,
    classes: ['Bard', 'Sorcerer', 'Warlock', 'Wizard'],
    source: 'PHB',
    description: 'You create a sound or an image of an object within range.',
  },
  {
    id: 'vicious-mockery',
    name: 'Vicious Mockery',
    level: 0,
    school: 'Enchantment',
    castingTime: '1 action',
    range: '60 feet',
    components: 'V',
    duration: 'Instantaneous',
    ritual: false,
    concentration: false,
    classes: ['Bard'],
    source: 'PHB',
    description: 'The target must succeed on a Wisdom saving throw or take 1d4 psychic damage.',
  },
];

describe('v1.1.3 Features: Spells Advanced Search, Resizable Split, Tool Order, Vault, QR, Camera, Custom Content', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('supports . title-only spell search and positive/negative advanced filters (e.g. +Verbal, -Somatic)', async () => {
    vi.spyOn(dataLoader, 'spells').mockResolvedValue(SAMPLE_SPELLS);

    render(<App />);
    fireEvent.click(screen.getByTestId('tool-card-spells'));

    await waitFor(() => {
      expect(screen.getByTestId('spell-row-fireball')).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText('Search spells');

    // Without leading dot: matches BOTH Fireball (title) and Hellish Rebuke (description mentions fire)
    fireEvent.change(searchInput, { target: { value: 'fire' } });
    expect(screen.getByTestId('spell-row-fireball')).toBeInTheDocument();
    expect(screen.getByTestId('spell-row-hellish-rebuke')).toBeInTheDocument();

    // With leading dot (.fire): matches ONLY Fireball (title)
    fireEvent.change(searchInput, { target: { value: '.fire' } });
    expect(screen.getByTestId('title-only-badge')).toBeInTheDocument();
    expect(screen.getByTestId('spell-row-fireball')).toBeInTheDocument();
    expect(screen.queryByTestId('spell-row-hellish-rebuke')).toBeNull();

    // Clear search and open Advanced Search
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByLabelText('Toggle advanced spell search'));
    const advPanel = screen.getByTestId('spells-advanced-panel');

    // Click Verbal once -> + Include (pos)
    const verbalChip = within(advPanel).getByLabelText(/Component Verbal \(V\)/i);
    fireEvent.click(verbalChip);
    expect(verbalChip).toHaveAttribute('data-tristate', 'pos');

    // Click Somatic twice -> - Exclude (neg)
    const somaticChip = within(advPanel).getByLabelText(/Component Somatic \(S\)/i);
    fireEvent.click(somaticChip); // pos
    fireEvent.click(somaticChip); // neg
    expect(somaticChip).toHaveAttribute('data-tristate', 'neg');

    // Only Healing Word (V) and Vicious Mockery (V) have Verbal and NO Somatic
    expect(screen.getByTestId('spell-row-healing-word')).toBeInTheDocument();
    expect(screen.getByTestId('spell-row-vicious-mockery')).toBeInTheDocument();
    expect(screen.queryByTestId('spell-row-fireball')).toBeNull();
    expect(screen.queryByTestId('spell-row-hellish-rebuke')).toBeNull();
    expect(screen.queryByTestId('spell-row-minor-illusion')).toBeNull();

    // Filter +Wisdom save -> leaves only Vicious Mockery
    const wisChip = within(advPanel).getByLabelText(/Save WIS/i);
    fireEvent.click(wisChip);
    expect(screen.getByTestId('spell-row-vicious-mockery')).toBeInTheDocument();
    expect(screen.queryByTestId('spell-row-healing-word')).toBeNull();
  });

  it('allows resizing split-screen panes by dragging the divider border and double-click resetting to 50%', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('Toggle Split-Screen'));

    const container = screen.getByTestId('split-container');
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 800,
      width: 400,
      height: 800,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    const divider = screen.getByTestId('split-divider');
    expect(container).toHaveAttribute('data-split-ratio', '50');

    // Drag vertical divider down to 600px / 800px = 75%
    fireEvent.pointerDown(divider, { pointerId: 1, clientX: 200, clientY: 400 });
    fireEvent.pointerMove(divider, { pointerId: 1, clientX: 200, clientY: 600 });
    fireEvent.pointerUp(divider, { pointerId: 1, clientX: 200, clientY: 600 });

    expect(container).toHaveAttribute('data-split-ratio', '75');
    expect(screen.getByTestId('split-pane-1')).toHaveStyle({ flexBasis: '75%' });

    // Double-click resets to 50%
    fireEvent.doubleClick(divider);
    expect(container).toHaveAttribute('data-split-ratio', '50');
  });

  it('supports alphabetical tool sorting and custom tool reordering in Settings', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('Settings'));

    const alphaCheckbox = screen.getByLabelText('Sort tools alphabetically') as HTMLInputElement;
    expect(alphaCheckbox.checked).toBe(false);
    fireEvent.click(alphaCheckbox);
    expect(alphaCheckbox.checked).toBe(true);

    // Return Home -> tools should appear in alphabetical order by shortName
    fireEvent.click(screen.getByLabelText('Home Grid'));
    const cards = Array.from(
      screen.getByTestId('home-tool-grid').querySelectorAll('[data-testid^="tool-card-"]')
    );
    const ids = cards.map((c) => c.getAttribute('data-testid')?.replace('tool-card-', ''));
    // '5e14 Shop' ('basic-shop') or 'Armor' ('armor') comes before 'Weapons' ('weapons')
    expect(ids.indexOf('armor')).toBeLessThan(ids.indexOf('weapons'));
    expect(ids.indexOf('bestiary')).toBeLessThan(ids.indexOf('spells'));
    expect(ids.indexOf('camera')).toBeLessThan(ids.indexOf('vault'));
  });

  it('encodes and decodes tagged QR payloads with embedded tags accurately across object types', () => {
    const encoded = encodeCustomObjectToQr({
      type: 'item',
      name: 'Flame Tongue [V2]',
      description: 'Deals extra 2d6 fire damage.\nGlows brightly.',
      fields: {
        category: 'Weapon',
        rarity: 'Rare',
        cost: '5000 gp',
        attunement: 'Yes',
      },
      tags: ['sword', 'fire'],
    });

    expect(encoded).toContain('[MEC:V1]');
    expect(encoded).toContain('[TYPE:item]');
    expect(encoded).toContain('[RARITY:Rare]');
    expect(encoded).toContain('[COST:5000 gp]');

    const decoded = decodeQrPayload(encoded);
    expect(decoded.isStructured).toBe(true);
    expect(decoded.object?.type).toBe('item');
    expect(decoded.object?.name).toBe('Flame Tongue [V2]');
    expect(decoded.object?.fields.rarity).toBe('Rare');
    expect(decoded.object?.fields.cost).toBe('5000 gp');
    expect(decoded.object?.description).toBe('Deals extra 2d6 fire damage.\nGlows brightly.');
    expect(decoded.object?.tags).toEqual(['sword', 'fire']);
  });

  it('connects Custom Content -> QR Generator -> Vault and Camera QR Decoder -> Custom Content', async () => {
    render(<App />);

    // 1. Open Custom Content -> create a custom Item and send it straight to QR Generator
    fireEvent.click(screen.getByTestId('tool-card-custom-content'));
    expect(screen.getByTestId('custom-content-subselector')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('New Item'));

    fireEvent.change(screen.getByLabelText('Custom object name'), {
      target: { value: 'Ring of Frost' },
    });
    fireEvent.change(screen.getByLabelText('Rarity'), { target: { value: 'Uncommon' } });
    fireEvent.change(screen.getByLabelText('Cost / Value'), { target: { value: '800 gp' } });
    fireEvent.change(screen.getByLabelText('Custom object description'), {
      target: { value: 'Grants resistance to cold damage.' },
    });
    fireEvent.click(screen.getByText(/Save & Make QR/i));

    // QR Generator opens pre-filled with Ring of Frost
    expect(screen.getByText(/Tagged Object QR Generator/i)).toBeInTheDocument();
    expect((screen.getByLabelText('Object name') as HTMLInputElement).value).toBe('Ring of Frost');

    // Inspect embedded tags
    fireEvent.click(screen.getByText('Inspect Tags'));
    const rawPayload = screen.getByTestId('qr-encoded-payload').textContent ?? '';
    expect(rawPayload).toContain('[TYPE:item]');
    expect(rawPayload).toContain('[NAME:Ring of Frost]');
    expect(rawPayload).toContain('[RARITY:Uncommon]');
    expect(rawPayload).toContain('[COST:800 gp]');

    // Wait for offline QR dataURL image to generate, then save QR to Vault
    await waitFor(() => {
      expect(screen.getByTestId('generated-qr-image')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Save to Vault'));

    // Open Vault and verify the saved QR card exists
    fireEvent.click(screen.getByLabelText('Home Grid'));
    fireEvent.click(screen.getByTestId('tool-card-vault'));
    await waitFor(() => {
      expect(screen.getByText('Ring of Frost (QR)')).toBeInTheDocument();
    });

    // 2. Open Camera tool -> QR Scan mode -> decode a tagged Creature QR -> save as Creature
    fireEvent.click(screen.getByLabelText('Home Grid'));
    fireEvent.click(screen.getByTestId('tool-card-camera'));
    fireEvent.click(screen.getByText('Scan QR'));
    fireEvent.click(screen.getByText('Decode QR Tags'));

    const creaturePayload =
      '[MEC:V1][TYPE:creature][NAME:Shadow Stalker][CR:6][AC:16][HP:92][DESC:Ambushes from dim light.]';
    fireEvent.change(screen.getByLabelText('Paste QR tagged payload'), {
      target: { value: creaturePayload },
    });
    fireEvent.click(screen.getByText('Reconstruct Object from Tags'));

    const resultCard = screen.getByTestId('decoded-qr-result');
    expect(within(resultCard).getByText('Shadow Stalker')).toBeInTheDocument();
    expect(within(resultCard).getByText(/Ambushes from dim light/i)).toBeInTheDocument();
    fireEvent.click(within(resultCard).getByText('Save as Creature'));

    // Open Custom Content -> Creatures -> verify Shadow Stalker is saved there!
    fireEvent.click(screen.getByLabelText('Home Grid'));
    fireEvent.click(screen.getByTestId('tool-card-custom-content'));
    fireEvent.click(within(screen.getByTestId('custom-cat-creature')).getByText('Creatures'));
    expect(screen.getByText('Shadow Stalker')).toBeInTheDocument();
  });
});

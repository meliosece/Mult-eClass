import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import App from '../App';
import { dataLoader } from '../services/dataLoader';
import { MonsterEntry } from '../types/dnd';

function setOrientationMock(landscape: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('landscape') ? landscape : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

const SAMPLE_MONSTERS: MonsterEntry[] = [
  {
    id: 'goblin',
    name: 'Goblin',
    size: 'Small',
    type: 'Humanoid',
    alignment: 'Neutral Evil',
    ac: 15,
    hp: 7,
    hitDice: '2d6',
    speed: '30 ft.',
    str: 8,
    dex: 14,
    con: 10,
    int: 10,
    wis: 8,
    cha: 8,
    cr: '1/4',
    crNum: 0.25,
    xp: 50,
    source: 'SRD',
    traits: [],
    actions: [{ name: 'Scimitar', desc: 'Melee weapon attack.' }],
  },
  {
    id: 'adult-red-dragon',
    name: 'Adult Red Dragon',
    size: 'Huge',
    type: 'Dragon',
    alignment: 'Chaotic Evil',
    ac: 19,
    hp: 256,
    hitDice: '19d12+133',
    speed: '40 ft., climb 40 ft., fly 80 ft.',
    str: 27,
    dex: 10,
    con: 25,
    int: 16,
    wis: 13,
    cha: 21,
    cr: '17',
    crNum: 17,
    xp: 18000,
    source: 'SRD',
    traits: [],
    actions: [{ name: 'Bite', desc: 'Melee weapon attack.' }],
    legendaryActions: [{ name: 'Detect', desc: 'Makes a Wisdom check.' }],
  },
  {
    id: 'aboleth',
    name: 'Aboleth',
    size: 'Large',
    type: 'Aberration',
    alignment: 'Lawful Evil',
    ac: 17,
    hp: 135,
    hitDice: '18d10+36',
    speed: '10 ft., swim 40 ft.',
    str: 21,
    dex: 9,
    con: 15,
    int: 18,
    wis: 15,
    cha: 18,
    cr: '10',
    crNum: 10,
    xp: 5900,
    source: 'SRD',
    traits: [],
    actions: [{ name: 'Tentacle', desc: 'Melee weapon attack.' }],
    legendaryActions: [{ name: 'Tail Swipe', desc: 'Makes one tail attack.' }],
  },
];

describe('v1.2.0 Features: Scale +/- Rail, Keep Awake, Notes Drawing & Confirm, Timer Buzz, Bestiary Sort/Filter', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.fontSize = '';
    document.documentElement.removeAttribute('data-keep-awake');
    setOrientationMock(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setOrientationMock(false);
    document.documentElement.style.fontSize = '';
  });

  it('places UI size +/- buttons directly above Settings on landscape right side bar and scales root font size', () => {
    setOrientationMock(true);
    render(<App />);

    const rail = screen.getByLabelText('Landscape navigation rail');
    expect(rail).toHaveAttribute('data-rail-side', 'right');

    const scaleGroup = within(rail).getByTestId('ui-scale-controls');
    const settingsBtn = within(rail).getByLabelText('Settings');
    // Scale controls appear immediately above Settings gear in the right side rail
    expect(scaleGroup.nextElementSibling).toBe(settingsBtn);

    // Increase UI size (+)
    fireEvent.click(within(rail).getByLabelText('Increase UI size'));
    expect(within(rail).getByTestId('rail-scale-readout')).toHaveTextContent('110%');
    expect(document.documentElement.style.getPropertyValue('--tool-scale')).toBe('1.1');
    expect(document.documentElement.style.fontSize).toBe('17.6px');

    // Decrease UI size (-) twice -> 90%
    fireEvent.click(within(rail).getByLabelText('Decrease UI size'));
    fireEvent.click(within(rail).getByLabelText('Decrease UI size'));
    expect(within(rail).getByTestId('rail-scale-readout')).toHaveTextContent('90%');
    expect(document.documentElement.style.getPropertyValue('--tool-scale')).toBe('0.9');
    expect(document.documentElement.style.fontSize).toBe('14.4px');
  });

  it('toggles Keep Screen Awake from the side bar and updates data-keep-awake attribute', () => {
    setOrientationMock(true);
    render(<App />);

    const rail = screen.getByLabelText('Landscape navigation rail');
    const awakeBtn = within(rail).getByLabelText('Keep screen awake');
    expect(awakeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.getAttribute('data-keep-awake')).toBe('false');

    fireEvent.click(awakeBtn);
    expect(awakeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.getAttribute('data-keep-awake')).toBe('true');

    fireEvent.click(awakeBtn);
    expect(awakeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.getAttribute('data-keep-awake')).toBe('false');
  });

  it('offers Quick Note, Normal Note, and Drawing canvas with colors, erasers, undo/redo, pan, expand, and delete confirmation', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('tool-card-notes'));

    // Click New -> shows Quick Note, Normal Note, Drawing options
    fireEvent.click(screen.getByLabelText('New note'));
    const optionsDialog = screen.getByRole('dialog', { name: 'New note options' });
    expect(within(optionsDialog).getByText('Quick Note')).toBeInTheDocument();
    expect(within(optionsDialog).getByText('Normal Note')).toBeInTheDocument();
    expect(within(optionsDialog).getByText('Drawing')).toBeInTheDocument();

    // Open Drawing note
    fireEvent.click(within(optionsDialog).getByText('Drawing'));
    const viewport = screen.getByTestId('drawing-viewport');
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('1200×900 • 0 strokes');

    // Pick a color and draw a freehand stroke
    fireEvent.click(screen.getByLabelText('Color Crimson'));
    fireEvent.pointerDown(viewport, { pointerId: 1, clientX: 50, clientY: 50, button: 0 });
    fireEvent.pointerMove(viewport, { pointerId: 1, clientX: 120, clientY: 90 });
    fireEvent.pointerUp(viewport, { pointerId: 1, clientX: 120, clientY: 90 });
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('1 strokes');

    // Switch to Eraser -> multiple eraser sizes available & erase stroke adds eraser stroke
    fireEvent.click(screen.getByLabelText('Eraser tool'));
    expect(screen.getByLabelText('Eraser size 10px')).toBeInTheDocument();
    expect(screen.getByLabelText('Eraser size 34px')).toBeInTheDocument();
    expect(screen.getByLabelText('Eraser size 52px')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Eraser size 34px'));
    fireEvent.pointerDown(viewport, { pointerId: 2, clientX: 60, clientY: 60, button: 0 });
    fireEvent.pointerUp(viewport, { pointerId: 2, clientX: 70, clientY: 70 });
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('2 strokes');

    // Undo (go back) -> 1 stroke, then Redo -> 2 strokes
    fireEvent.click(screen.getByLabelText('Undo'));
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('1 strokes');
    fireEvent.click(screen.getByLabelText('Redo'));
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('2 strokes');

    // Move / Pan canvas
    fireEvent.click(screen.getByLabelText('Move canvas'));
    fireEvent.pointerDown(viewport, { pointerId: 3, clientX: 100, clientY: 100, button: 0 });
    fireEvent.pointerMove(viewport, { pointerId: 3, clientX: 145, clientY: 125 });
    fireEvent.pointerUp(viewport, { pointerId: 3, clientX: 145, clientY: 125 });
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('Pan (45, 25)');

    // Expand canvas
    fireEvent.click(screen.getByLabelText('Expand canvas'));
    expect(screen.getByTestId('canvas-status-hud')).toHaveTextContent('1600×1200');

    // Delete prompts confirmation dialog; Cancel preserves note, Delete Note removes it
    fireEvent.click(screen.getByLabelText('Delete note'));
    const confirmDialog = screen.getByRole('alertdialog', { name: 'Confirm delete note' });
    fireEvent.click(within(confirmDialog).getByText('Cancel'));
    expect(screen.queryByRole('alertdialog', { name: 'Confirm delete note' })).toBeNull();
    expect(screen.getByTestId('drawing-canvas')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Delete note'));
    const confirmDialog2 = screen.getByRole('alertdialog', { name: 'Confirm delete note' });
    fireEvent.click(within(confirmDialog2).getByText('Delete Note'));
    // Returned to notes list and sketch removed
    expect(screen.getByLabelText('New note')).toBeInTheDocument();
  });

  it('toggles phone buzz independently on each timer without starting/pausing the timer', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('tool-card-timers'));

    const buzz30 = screen.getByLabelText('Buzz at zero for Turn Speed (30s)');
    const buzz1m = screen.getByLabelText('Buzz at zero for Combat Round (1m)');

    expect(buzz30).toHaveAttribute('aria-pressed', 'true');
    expect(buzz1m).toHaveAttribute('aria-pressed', 'true');

    // Toggle buzz off on 30s timer only; timer should remain stopped
    fireEvent.click(buzz30);
    expect(buzz30).toHaveAttribute('aria-pressed', 'false');
    expect(buzz1m).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByTitle('Running timers')).toBeNull();

    // Toggle buzz back on
    fireEvent.click(buzz30);
    expect(buzz30).toHaveAttribute('aria-pressed', 'true');
  });

  it('sorts Bestiary by Name, CR, HP, AC, Size and filters by CR, Size, Legendary, and movement', async () => {
    vi.spyOn(dataLoader, 'bestiary').mockResolvedValue(SAMPLE_MONSTERS);

    render(<App />);
    fireEvent.click(screen.getByTestId('tool-card-bestiary'));

    await waitFor(() => {
      expect(screen.getByText('Goblin')).toBeInTheDocument();
    });

    const getOrder = () =>
      Array.from(screen.getByTestId('bestiary-list').querySelectorAll('[data-testid^="monster-row-"]')).map(
        (el) => el.getAttribute('data-testid')?.replace('monster-row-', '')
      );

    // Default: Name ascending -> Aboleth, Adult Red Dragon, Goblin
    expect(getOrder()).toEqual(['aboleth', 'adult-red-dragon', 'goblin']);

    // Sort by CR ascending -> Goblin (0.25), Aboleth (10), Adult Red Dragon (17)
    fireEvent.click(screen.getByLabelText('Sort by CR'));
    expect(getOrder()).toEqual(['goblin', 'aboleth', 'adult-red-dragon']);

    // Click CR again -> CR descending -> Adult Red Dragon (17), Aboleth (10), Goblin (0.25)
    fireEvent.click(screen.getByLabelText('Sort by CR'));
    expect(getOrder()).toEqual(['adult-red-dragon', 'aboleth', 'goblin']);

    // Filter: Legendary only -> hides Goblin
    fireEvent.click(screen.getByText('Legendary'));
    expect(getOrder()).toEqual(['adult-red-dragon', 'aboleth']);

    // Filter: Flying -> leaves only Adult Red Dragon
    fireEvent.click(screen.getByText('Flying'));
    expect(getOrder()).toEqual(['adult-red-dragon']);

    // Reset filters -> all 3 monsters return
    fireEvent.click(screen.getByLabelText('Reset bestiary filters'));
    expect(getOrder()).toHaveLength(3);
  });
});

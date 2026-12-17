import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import App from '../App';
import { APP_VERSION, APP_VERSION_CODE, APP_VERSION_TAG } from '../version';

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

function triggerBackButton() {
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

describe('Landscape Mode, Display Settings, Back Button & Version Sync', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.fontSize = '';
    setOrientationMock(false);
  });

  afterEach(() => {
    setOrientationMock(false);
    document.documentElement.style.fontSize = '';
  });

  it('activates landscape layout with side icon rail (no top header or inline search bar)', () => {
    setOrientationMock(true);
    render(<App />);

    const shell = screen.getByTestId('app-shell');
    expect(shell).toHaveAttribute('data-layout', 'landscape');
    expect(document.querySelector('header')).toBeNull();
    expect(screen.queryByPlaceholderText(/Filter 5e14 tools/i)).toBeNull();

    // Side rail has Home, Search, Split, and Settings icons
    expect(screen.getByLabelText('Landscape navigation rail')).toBeInTheDocument();
    expect(screen.getByLabelText('Home Grid')).toBeInTheDocument();
    expect(screen.getByLabelText('Search tools')).toBeInTheDocument();
    expect(screen.getByLabelText('Toggle Split-Screen')).toBeInTheDocument();
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();
  });

  it('opens floating search popover from side Search icon and launches matching tool', () => {
    setOrientationMock(true);
    render(<App />);

    fireEvent.click(screen.getByLabelText('Search tools'));
    const searchInput = screen.getByLabelText('Search tools input');
    expect(searchInput).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'dice' } });
    fireEvent.keyDown(searchInput, { key: 'Enter' });

    // Popover closed and Dice Roller opened
    expect(screen.queryByLabelText('Search tools input')).toBeNull();
    expect(screen.getByText(/Tap any die below to roll/i)).toBeInTheDocument();
  });

  it('renders pinned tools as a collapsible side bar in landscape mode', () => {
    setOrientationMock(true);
    render(<App />);

    const dock = screen.getByLabelText('Pinned tools dock');
    expect(dock).toHaveAttribute('data-dock-mode', 'landscape-expanded');

    // Collapse the landscape pinned sidebar
    fireEvent.click(screen.getByLabelText('Collapse pinned tools'));
    expect(screen.getByLabelText('Pinned tools dock')).toHaveAttribute(
      'data-dock-mode',
      'landscape-collapsed'
    );

    // Expand it back
    fireEvent.click(screen.getByLabelText('Expand pinned tools'));
    expect(screen.getByLabelText('Pinned tools dock')).toHaveAttribute(
      'data-dock-mode',
      'landscape-expanded'
    );
  });

  it('automatically adjusts split-screen to Left/Right (horizontal) in landscape and Top/Bottom in portrait', () => {
    // Portrait: defaults to vertical (Top/Bottom)
    setOrientationMock(false);
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByLabelText('Toggle Split-Screen'));
    expect(screen.getByTestId('split-container')).toHaveAttribute(
      'data-split-orientation',
      'vertical'
    );
    unmount();

    // Landscape: automatically splits Left/Right (horizontal)
    setOrientationMock(true);
    render(<App />);
    fireEvent.click(screen.getByLabelText('Toggle Split-Screen'));
    expect(screen.getByTestId('split-container')).toHaveAttribute(
      'data-split-orientation',
      'horizontal'
    );
    expect(screen.getByTestId('split-container').className).toContain('flex-row');
  });

  it('supports Full-Screen Landscape toggle, Tool Size Scale, and Hide Tool Descriptions in Settings', () => {
    setOrientationMock(true);
    render(<App />);

    // Default: fullscreen landscape active & tool descriptions visible
    expect(document.documentElement.getAttribute('data-landscape-fullscreen')).toBe('true');
    expect(screen.getByTestId('tool-desc-initiative')).toBeInTheDocument();

    // Open Settings via side rail icon
    fireEvent.click(screen.getByLabelText('Settings'));

    // Toggle Full-Screen Landscape off
    const fullscreenCheckbox = screen.getByLabelText('Full-Screen Landscape') as HTMLInputElement;
    expect(fullscreenCheckbox.checked).toBe(true);
    fireEvent.click(fullscreenCheckbox);
    expect(fullscreenCheckbox.checked).toBe(false);
    expect(document.documentElement.getAttribute('data-landscape-fullscreen')).toBe('false');

    // Scale UI down to 80%
    fireEvent.click(screen.getByText('XS 80%'));
    expect(screen.getByTestId('tool-scale-value')).toHaveTextContent('80%');
    expect(document.documentElement.style.getPropertyValue('--tool-scale')).toBe('0.8');

    // Enable Hide Tool Descriptions
    const hideDescCheckbox = screen.getByLabelText('Hide Tool Descriptions') as HTMLInputElement;
    expect(hideDescCheckbox.checked).toBe(false);
    fireEvent.click(hideDescCheckbox);
    expect(hideDescCheckbox.checked).toBe(true);

    // Return Home -> descriptions hidden, icon + name remain
    fireEvent.click(screen.getByLabelText('Home Grid'));
    expect(screen.queryByTestId('tool-desc-initiative')).toBeNull();
    expect(screen.getAllByText('Initiative').length).toBeGreaterThanOrEqual(1);
  });

  it('navigates one level back with the phone Back button across tools, swaps, split screen, settings, and sub-views', () => {
    setOrientationMock(false);
    render(<App />);

    // 1. Home -> Initiative -> Dice -> Initiative -> Back -> Dice -> Back -> Initiative -> Back -> Home
    fireEvent.click(screen.getByTestId('tool-card-initiative'));
    expect(screen.getByText('Quick Add')).toBeInTheDocument();

    // Switch to Dice via Pinned Dock
    const dock = screen.getByLabelText('Pinned tools dock');
    fireEvent.click(dock.querySelector('button[title="Dice Roller"]')!);
    expect(screen.getByText(/Tap any die below to roll/i)).toBeInTheDocument();

    // Switch back to Initiative via Pinned Dock
    fireEvent.click(dock.querySelector('button[title="Initiative Tracker"]')!);
    expect(screen.getByText('Quick Add')).toBeInTheDocument();

    // Back -> Dice
    triggerBackButton();
    expect(screen.getByText(/Tap any die below to roll/i)).toBeInTheDocument();

    // Back -> Initiative
    triggerBackButton();
    expect(screen.getByText('Quick Add')).toBeInTheDocument();

    // Open Settings from Initiative -> Back returns to Initiative
    fireEvent.click(screen.getByLabelText('Settings'));
    expect(screen.getByText(/Settings & Workspace/i)).toBeInTheDocument();
    triggerBackButton();
    expect(screen.getByText('Quick Add')).toBeInTheDocument();

    // Enable Split Screen -> Back exits split screen back to Initiative
    fireEvent.click(screen.getByLabelText('Toggle Split-Screen'));
    expect(screen.getByTestId('split-container')).toBeInTheDocument();
    triggerBackButton();
    expect(screen.queryByTestId('split-container')).toBeNull();
    expect(screen.getByText('Quick Add')).toBeInTheDocument();

    // Back -> Home
    triggerBackButton();
    expect(screen.getByTestId('home-tool-grid')).toBeInTheDocument();

    // 2. Tool sub-view (Notes list -> open note -> Back to Notes list -> Back to Home)
    fireEvent.click(screen.getByTestId('tool-card-notes'));
    fireEvent.click(screen.getByText(/Campaign Quick-Start/i));
    // Inside note editor view
    expect(screen.getByPlaceholderText(/Note title/i)).toBeInTheDocument();

    // First Back closes note detail back to Notes list
    triggerBackButton();
    expect(screen.queryByPlaceholderText(/Note title/i)).toBeNull();
    expect(screen.getByText(/Campaign Quick-Start/i)).toBeInTheDocument();

    // Second Back returns from Notes list to Home
    triggerBackButton();
    expect(screen.getByTestId('home-tool-grid')).toBeInTheDocument();
  });

  it('keeps package.json, src/version.ts, and android/app/build.gradle synchronized at v1.1.1', () => {
    const root = process.cwd();
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');

    expect(APP_VERSION).toBe('1.1.1');
    expect(APP_VERSION_TAG).toBe('v1.1.1');
    expect(APP_VERSION_CODE).toBe(10101);
    expect(pkg.version).toBe(APP_VERSION);
    expect(gradle).toContain(`versionName "${APP_VERSION}"`);
    expect(gradle).toContain(`versionCode ${APP_VERSION_CODE}`);
  });
});

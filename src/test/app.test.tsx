import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

describe('Mult-eClass Core Workflows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the Home grid with 15+ tools and switches themes & dock positions in Settings', () => {
    render(<App />);
    expect(screen.getAllByText('Initiative').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Spells').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bestiary').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Magic Shop').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Multiclass').length).toBeGreaterThanOrEqual(1);

    // Open Settings and switch theme to Solar Overdrive (orange-red)
    fireEvent.click(screen.getByLabelText('Settings'));
    fireEvent.click(screen.getByText('Solar Overdrive'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('orange-red');

    // Switch theme to Synthwave Pulse (purple-blue)
    fireEvent.click(screen.getByText('Synthwave Pulse'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('purple-blue');

    // Switch dock position to Top Banner
    fireEvent.click(screen.getByText('Top Banner'));
    expect(screen.getByLabelText('Pinned tools dock')).toBeInTheDocument();
  });

  it('tracks Initiative combatant damage total and remaining HP via HP dialog', () => {
    render(<App />);
    fireEvent.click(screen.getAllByText('Initiative')[0]);

    // Quick Add a combatant
    fireEvent.click(screen.getByText('Quick Add'));
    fireEvent.change(screen.getByPlaceholderText(/Name/i), { target: { value: 'Goblin Chief' } });
    fireEvent.click(screen.getByText('Add to Initiative Order'));

    expect(screen.getByText('Goblin Chief')).toBeInTheDocument();

    // Press HP pill to open damage dialog (default 24/24)
    fireEvent.click(screen.getByText('24/24'));
    const dmgInput = screen.getByPlaceholderText(/Enter damage taken/i);
    fireEvent.change(dmgInput, { target: { value: '9' } });
    fireEvent.click(screen.getByText(/Apply Damage/i));

    // Remaining HP should be 15/24 and Total Damage should be 9
    expect(screen.getByText('15/24')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();

    // Deal another 4 damage -> Remaining 11/24, Total Damage 13
    fireEvent.click(screen.getByText('15/24'));
    fireEvent.change(screen.getByPlaceholderText(/Enter damage taken/i), { target: { value: '4' } });
    fireEvent.click(screen.getByText(/Apply Damage/i));

    expect(screen.getByText('11/24')).toBeInTheDocument();
    expect(screen.getByText('13')).toBeInTheDocument();
  });

  it('keeps timers running when switching tools and supports split-screen mode', () => {
    render(<App />);
    fireEvent.click(screen.getAllByText('Timers')[0]);
    fireEvent.click(screen.getByText('Turn Speed (30s)'));

    // Switch to Dice Roller while timer continues running
    fireEvent.click(screen.getByLabelText('Home Grid'));
    fireEvent.click(screen.getAllByText('Dice')[0]);
    expect(screen.getByTitle('Running timers')).toHaveTextContent('1');

    // Enable split-screen
    fireEvent.click(screen.getByLabelText('Toggle Split-Screen'));
    expect(screen.getByLabelText('Primary split pane tool')).toBeInTheDocument();
    expect(screen.getByLabelText('Secondary split pane tool')).toBeInTheDocument();
  });
});

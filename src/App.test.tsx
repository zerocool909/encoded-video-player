import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { CURATED_LIST_URL, HEADLINE_APPS } from './pages/VideoCompressor';
import { PLAYER_SHORTCUTS } from './components/ShortcutHelpOverlay';

afterEach(cleanup);

function expectSafeExternalLink(link: HTMLElement, href: string) {
  expect(link.tagName).toBe('A');
  expect(link).toHaveAttribute('href', href);
  expect(link).toHaveAttribute('target', '_blank');
  const rel = link.getAttribute('rel') ?? '';
  expect(rel.split(/\s+/)).toEqual(
    expect.arrayContaining(['noopener', 'noreferrer']),
  );
  expect(link.textContent?.trim().length).toBeGreaterThan(0);
}

describe('Clip Compressor source-clip path', () => {
  test('renders the page heading and workflow', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Clip Compressor' }),
    ).toBeInTheDocument();

    for (const step of ['Download', 'Load', 'Inspect', 'Compress']) {
      expect(
        screen.getByRole('heading', { level: 3, name: step }),
      ).toBeInTheDocument();
    }
  });

  test('links the curated list from the page copy', () => {
    render(<App />);

    const listLinks = screen.getAllByRole('link', {
      name: /awesome-video-downloaders/i,
    });
    expect(listLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of listLinks) {
      expectSafeExternalLink(link, CURATED_LIST_URL);
    }
  });

  test('links each headline app and notes its platform', () => {
    render(<App />);

    for (const app of HEADLINE_APPS) {
      const link = screen.getByRole('link', {
        name: new RegExp(app.name, 'i'),
      });
      expectSafeExternalLink(link, app.href);
    }

    expect(
      screen.getAllByText(/Windows, macOS, and Linux/).length,
    ).toBeGreaterThanOrEqual(HEADLINE_APPS.length);
  });

  test('samples empty state links the list and is keyboard reachable', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'No sample clips yet' }),
    ).toBeInTheDocument();

    const sourceLink = screen.getByRole('link', {
      name: /find a source clip/i,
    });
    expectSafeExternalLink(sourceLink, CURATED_LIST_URL);

    sourceLink.focus();
    expect(sourceLink).toHaveFocus();
    expect(sourceLink.tabIndex).toBe(0);
  });

  test('states the terms and local-law responsibility note', () => {
    render(<App />);

    expect(screen.getByText(/terms of service/i)).toBeInTheDocument();
    expect(screen.getByText(/laws where you live/i)).toBeInTheDocument();
    expect(
      screen.getByText(/only download clips you have the right to use/i),
    ).toBeInTheDocument();
  });

  test('renders without fetching when the external list is unreachable', () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Clip Compressor' }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});

function openShortcutHelp() {
  fireEvent.keyDown(document, { key: '?' });
  return screen.getByRole('dialog');
}

describe('Keyboard shortcut help overlay', () => {
  test('opens when ? is pressed and closes on Escape', () => {
    render(<App />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const dialog = openShortcutHelp();
    expect(dialog).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('renders an accessible dialog with the main shortcuts listed', () => {
    render(<App />);

    const dialog = openShortcutHelp();
    expect(dialog).toHaveAttribute('role', 'dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName(/keyboard shortcuts/i);

    for (const shortcut of PLAYER_SHORTCUTS) {
      expect(
        within(dialog).getByText(shortcut.label),
      ).toBeInTheDocument();
    }

    for (const topic of [
      /play \/ pause/i,
      /seek/i,
      /volume/i,
      /mute/i,
      /fullscreen/i,
      /picture-in-picture/i,
    ]) {
      expect(within(dialog).getAllByText(topic).length).toBeGreaterThan(0);
    }
  });

  test('opens from the keyboard shortcuts button', () => {
    render(<App />);

    const opener = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    fireEvent.click(opener);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('closes when the backdrop is clicked and stays open on inner clicks', () => {
    render(<App />);

    const dialog = openShortcutHelp();
    fireEvent.click(
      within(dialog).getByRole('heading', { name: 'Keyboard shortcuts' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('traps focus inside the overlay while it is open', () => {
    render(<App />);

    const dialog = openShortcutHelp();
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(1);
    expect(buttons[0]).toHaveFocus();

    const last = buttons[buttons.length - 1];
    last.focus();

    fireEvent.keyDown(last, { key: 'Tab' });
    expect(buttons[0]).toHaveFocus();

    fireEvent.keyDown(buttons[0], { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    for (let step = 0; step < 5; step += 1) {
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Tab' });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  test('returns focus to the previously focused element on close', () => {
    render(<App />);

    const opener = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    opener.focus();
    expect(opener).toHaveFocus();

    fireEvent.keyDown(document, { key: '?' });
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(
      true,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  test('logs no console errors while opening and closing the overlay', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);
    fireEvent.keyDown(document, { key: '?' });
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    fireEvent.click(screen.getByRole('dialog'));

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe('Player keyboard shortcuts', () => {
  test('toggles mute and changes volume from the keyboard', () => {
    render(<App />);

    const volume = screen.getByRole('slider', { name: 'Volume' });
    expect((volume as HTMLInputElement).value).toBe('1');

    fireEvent.keyDown(document, { key: 'm' });
    expect(screen.getByRole('button', { name: 'Unmute' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'm' });
    expect(screen.getByRole('button', { name: 'Mute' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect((volume as HTMLInputElement).value).toBe('0.9');
  });

  test('fullscreen and picture-in-picture shortcuts do not throw', () => {
    render(<App />);

    expect(() => fireEvent.keyDown(document, { key: 'f' })).not.toThrow();
    expect(() => fireEvent.keyDown(document, { key: 'p' })).not.toThrow();
    expect(() => fireEvent.keyDown(document, { key: ' ' })).not.toThrow();
    expect(() => fireEvent.keyDown(document, { key: 'ArrowLeft' })).not.toThrow();
  });
});

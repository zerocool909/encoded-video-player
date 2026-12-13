import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { CURATED_LIST_URL, HEADLINE_APPS } from './pages/VideoCompressor';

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

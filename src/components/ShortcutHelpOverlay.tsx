import { useEffect, useId, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Center } from '@astryxdesign/core/Center';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Kbd } from '@astryxdesign/core/Kbd';
import { List, ListItem } from '@astryxdesign/core/List';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { XMarkIcon } from '@heroicons/react/24/outline';

export interface PlayerShortcut {
  label: string;
  keys: string[];
}

export const PLAYER_SHORTCUTS: PlayerShortcut[] = [
  { label: 'Play / pause', keys: ['space', 'k'] },
  { label: 'Seek back 5 seconds', keys: ['left'] },
  { label: 'Seek forward 5 seconds', keys: ['right'] },
  { label: 'Volume up', keys: ['up'] },
  { label: 'Volume down', keys: ['down'] },
  { label: 'Mute / unmute', keys: ['m'] },
  { label: 'Fullscreen', keys: ['f'] },
  { label: 'Picture-in-picture (PiP)', keys: ['p'] },
  { label: 'Show keyboard shortcuts', keys: ['?'] },
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      !element.hidden &&
      element.getAttribute('aria-hidden') !== 'true',
  );
}

export interface ShortcutHelpOverlayProps {
  onClose: () => void;
}

/**
 * Accessible modal overlay that lists the player's keyboard shortcuts.
 * Traps focus while it is open and returns focus to the opener on close.
 */
export function ShortcutHelpOverlay({ onClose }: ShortcutHelpOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const opener = document.activeElement;
    if (opener instanceof HTMLElement && opener !== document.body) {
      openerRef.current = opener;
    }

    const dialog = dialogRef.current;
    if (dialog) {
      const focusable = getFocusableElements(dialog);
      (focusable[0] ?? dialog).focus();
    }

    return () => {
      const openerToRestore = openerRef.current;
      openerRef.current = null;
      if (openerToRestore?.isConnected) {
        openerToRestore.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const dialog = dialogRef.current;
      if (!dialog) {
        return;
      }

      event.preventDefault();
      const focusable = getFocusableElements(dialog);
      if (focusable.length === 0) {
        dialog.focus();
        return;
      }

      const activeIndex = focusable.indexOf(
        document.activeElement as HTMLElement,
      );
      const offset = event.shiftKey ? -1 : 1;
      const nextIndex =
        activeIndex === -1
          ? event.shiftKey
            ? focusable.length - 1
            : 0
          : (activeIndex + offset + focusable.length) % focusable.length;
      focusable[nextIndex].focus();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  return (
    <Center
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      tabIndex={-1}
      padding={6}
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--color-overlay)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}>
      <Card padding={6} elevation="high" width="100%" maxWidth={560}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="start">
            <VStack gap={1} maxWidth={440}>
              <Heading level={2} id={titleId}>
                Keyboard shortcuts
              </Heading>
              <Text type="supporting" color="secondary" id={descriptionId}>
                Play and inspect a clip without leaving the keyboard. Press
                Escape to close this help.
              </Text>
            </VStack>
            <StackItem size="fill" />
            <Button
              label="Close keyboard shortcuts"
              isIconOnly
              variant="ghost"
              icon={<Icon icon={XMarkIcon} />}
              onClick={onClose}
            />
          </HStack>

          <List hasDividers density="compact">
            {PLAYER_SHORTCUTS.map((shortcut) => (
              <ListItem
                key={shortcut.label}
                label={shortcut.label}
                endContent={
                  <HStack gap={1}>
                    {shortcut.keys.map((key) => (
                      <Kbd key={key} keys={key} />
                    ))}
                  </HStack>
                }
              />
            ))}
          </List>

          <HStack gap={3} vAlign="center">
            <Text type="supporting" color="secondary">
              Click the backdrop or press Escape to dismiss.
            </Text>
            <StackItem size="fill" />
            <Button label="Close" onClick={onClose} />
          </HStack>
        </VStack>
      </Card>
    </Center>
  );
}

export default ShortcutHelpOverlay;

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { AspectRatio } from '@astryxdesign/core/AspectRatio';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Kbd } from '@astryxdesign/core/Kbd';
import { Section } from '@astryxdesign/core/Section';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import {
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  ComputerDesktopIcon,
  FolderOpenIcon,
  PauseIcon,
  PlayIcon,
  QuestionMarkCircleIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
} from '@heroicons/react/24/outline';
import { ShortcutHelpOverlay } from '../components/ShortcutHelpOverlay';

const SEEK_STEP_SECONDS = 5;
const VOLUME_STEP = 0.1;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function isTextEntry(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select, [contenteditable="true"]') !==
      null
  );
}

function isActivationTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest('button, a, [role="button"], [role="slider"]') !== null
  );
}

/**
 * Player surface with a full keyboard shortcut set: play/pause, seek, volume,
 * mute, fullscreen and picture-in-picture. Pressing `?` opens the shortcut
 * help overlay.
 */
export function VideoPlayerSection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [clipName, setClipName] = useState<string | null>(null);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const openHelp = useCallback(() => setIsHelpOpen(true), []);
  const closeHelp = useCallback(() => setIsHelpOpen(false), []);

  useEffect(() => {
    return () => {
      if (clipUrl) {
        URL.revokeObjectURL(clipUrl);
      }
    };
  }, [clipUrl]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement != null);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const togglePlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || !clipUrl) {
      return;
    }
    if (video.paused) {
      const started = video.play();
      if (started && typeof started.catch === 'function') {
        started.catch(() => undefined);
      }
    } else {
      video.pause();
    }
  }, [clipUrl]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || !clipUrl) {
        return;
      }
      const limit = Number.isFinite(video.duration) ? video.duration : 0;
      const nextTime = clamp(video.currentTime + delta, 0, limit);
      video.currentTime = nextTime;
      setCurrentTime(nextTime);
    },
    [clipUrl],
  );

  const changeVolume = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const nextVolume = clamp(
      Math.round((video.volume + delta) * 100) / 100,
      0,
      1,
    );
    video.volume = nextVolume;
    if (nextVolume > 0) {
      video.muted = false;
    }
    setVolume(nextVolume);
    setIsMuted(video.muted);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void video.requestFullscreen();
      }
    } catch {
      // The browser refused the request; the player keeps its inline size.
    }
  }, []);

  const togglePictureInPicture = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        void document.exitPictureInPicture();
      } else {
        void video.requestPictureInPicture();
      }
    } catch {
      // Picture-in-picture is unavailable in this browser.
    }
  }, []);

  const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setClipUrl(nextUrl);
    setClipName(file.name);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isHelpOpen) {
        return;
      }

      const isHelpKey =
        event.key === '?' || (event.key === '/' && event.shiftKey);
      if (isHelpKey) {
        event.preventDefault();
        openHelp();
        return;
      }

      if (isTextEntry(event.target)) {
        return;
      }

      switch (event.key) {
        case ' ':
          if (isActivationTarget(event.target)) {
            return;
          }
          event.preventDefault();
          togglePlayback();
          return;
        case 'k':
        case 'K':
          togglePlayback();
          return;
        case 'ArrowLeft':
          event.preventDefault();
          seekBy(-SEEK_STEP_SECONDS);
          return;
        case 'ArrowRight':
          event.preventDefault();
          seekBy(SEEK_STEP_SECONDS);
          return;
        case 'ArrowUp':
          event.preventDefault();
          changeVolume(VOLUME_STEP);
          return;
        case 'ArrowDown':
          event.preventDefault();
          changeVolume(-VOLUME_STEP);
          return;
        case 'm':
        case 'M':
          toggleMute();
          return;
        case 'f':
        case 'F':
          toggleFullscreen();
          return;
        case 'p':
        case 'P':
          togglePictureInPicture();
          return;
        default:
          return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    changeVolume,
    isHelpOpen,
    openHelp,
    seekBy,
    toggleFullscreen,
    toggleMute,
    togglePictureInPicture,
    togglePlayback,
  ]);

  return (
    <Section variant="transparent" padding={0}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Heading level={2}>Player</Heading>
          <StackItem size="fill" />
          <HStack gap={2} vAlign="center">
            <Button
              label="Keyboard shortcuts"
              variant="secondary"
              icon={<Icon icon={QuestionMarkCircleIcon} />}
              onClick={openHelp}
            />
            <Kbd keys="?" />
          </HStack>
        </HStack>

        <Card padding={0} variant="muted" className="overflow-hidden">
          <AspectRatio ratio={16 / 9} fit="contain">
            <video
              ref={videoRef}
              className="h-full w-full"
              src={clipUrl ?? undefined}
              playsInline
              preload="metadata"
              aria-label="Video player"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={(event) =>
                setCurrentTime(event.currentTarget.currentTime)
              }
              onDurationChange={(event) =>
                setDuration(event.currentTarget.duration)
              }
              onVolumeChange={(event) => {
                setVolume(event.currentTarget.volume);
                setIsMuted(event.currentTarget.muted);
              }}
            />
          </AspectRatio>
        </Card>

        <VStack gap={3}>
          <input
            type="range"
            aria-label="Seek"
            className="w-full"
            min={0}
            max={duration > 0 ? duration : 0}
            step={0.1}
            value={duration > 0 ? Math.min(currentTime, duration) : 0}
            disabled={!clipUrl}
            onChange={(event) => {
              const nextTime = Number(event.currentTarget.value);
              const video = videoRef.current;
              if (video) {
                video.currentTime = nextTime;
              }
              setCurrentTime(nextTime);
            }}
          />

          <HStack gap={3} vAlign="center" wrap="wrap">
            <Button
              label={isPlaying ? 'Pause' : 'Play'}
              variant="primary"
              icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />}
              onClick={togglePlayback}
            />
            <Button
              label={isMuted ? 'Unmute' : 'Mute'}
              icon={
                <Icon icon={isMuted ? SpeakerXMarkIcon : SpeakerWaveIcon} />
              }
              onClick={toggleMute}
            />
            <input
              type="range"
              aria-label="Volume"
              className="w-32"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(event) => {
                const nextVolume = Number(event.currentTarget.value);
                const video = videoRef.current;
                if (video) {
                  video.volume = nextVolume;
                  video.muted = nextVolume === 0;
                }
                setVolume(nextVolume);
                setIsMuted(nextVolume === 0);
              }}
            />
            <Text type="supporting" color="secondary">
              {`${formatTime(currentTime)} / ${formatTime(duration)}`}
            </Text>
            <StackItem size="fill" />
            <Button
              label="Picture-in-picture"
              icon={<Icon icon={ComputerDesktopIcon} />}
              onClick={togglePictureInPicture}
            />
            <Button
              label="Fullscreen"
              icon={
                <Icon
                  icon={isFullscreen ? ArrowsPointingInIcon : ArrowsPointingOutIcon}
                />
              }
              onClick={toggleFullscreen}
            />
          </HStack>

          <HStack gap={3} vAlign="center" wrap="wrap">
            <Button
              label="Choose clip"
              icon={<Icon icon={FolderOpenIcon} />}
              onClick={() => fileInputRef.current?.click()}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
              onChange={handleFileChange}
            />
            <Text type="supporting" color="secondary">
              {clipName
                ? `Playing ${clipName} from this device.`
                : 'No clip loaded yet. Choose a video file — it stays on your device.'}
            </Text>
          </HStack>
        </VStack>
      </VStack>

      {isHelpOpen ? <ShortcutHelpOverlay onClose={closeHelp} /> : null}
    </Section>
  );
}

export default VideoPlayerSection;

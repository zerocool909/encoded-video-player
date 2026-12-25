import { Layout, LayoutContent, LayoutHeader } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Card } from '@astryxdesign/core/Card';
import { Section } from '@astryxdesign/core/Section';
import { Grid } from '@astryxdesign/core/Grid';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Divider } from '@astryxdesign/core/Divider';
import { Badge } from '@astryxdesign/core/Badge';
import { Icon } from '@astryxdesign/core/Icon';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { VideoPlayerSection } from './VideoPlayer';
import {
  ArrowDownTrayIcon,
  ArrowsPointingInIcon,
  ExclamationTriangleIcon,
  FilmIcon,
  FolderOpenIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';

export const CURATED_LIST_URL =
  'https://github.com/antonio-orionus/awesome-video-downloaders';

export interface HeadlineApp {
  name: string;
  href: string;
  platforms: string;
  description: string;
}

export const HEADLINE_APPS: HeadlineApp[] = [
  {
    name: 'Arroxy',
    href: 'https://github.com/antonio-orionus/Arroxy',
    platforms: 'Windows, macOS, and Linux',
    description:
      'Open-source desktop downloader with a built-in browser, playlists, and trim.',
  },
  {
    name: 'ytDownloader',
    href: 'https://github.com/aandrew-me/ytDownloader',
    platforms: 'Windows, macOS, and Linux',
    description:
      'Desktop app for downloading video and audio from hundreds of sites.',
  },
  {
    name: 'YTSage',
    href: 'https://github.com/oop7/YTSage',
    platforms: 'Windows, macOS, and Linux',
    description:
      'PySide6 YouTube downloader with quality, audio, subtitle, and metadata tools.',
  },
];

const WORKFLOW = [
  {
    title: 'Download',
    icon: ArrowDownTrayIcon,
    description:
      'Save a clip you have the right to use with an app from the curated list.',
  },
  {
    title: 'Load',
    icon: FolderOpenIcon,
    description:
      'Open the downloaded file in Clip Compressor. It stays on your device.',
  },
  {
    title: 'Inspect',
    icon: MagnifyingGlassIcon,
    description:
      'Check the clip’s format, size, and resolution before changing it.',
  },
  {
    title: 'Compress',
    icon: ArrowsPointingInIcon,
    description:
      'Choose a smaller target and save a compressed copy next to the original.',
  },
];

function WorkflowStep({
  index,
  title,
  description,
  icon,
}: {
  index: number;
  title: string;
  description: string;
  icon: typeof ArrowDownTrayIcon;
}) {
  return (
    <Card padding={4} variant="muted">
      <VStack gap={2}>
        <Icon icon={icon} size="lg" color="accent" />
        <HStack gap={2} vAlign="center">
          <Badge variant="neutral" label={String(index + 1)} />
          <Heading level={3}>{title}</Heading>
        </HStack>
        <Text type="supporting" color="secondary">
          {description}
        </Text>
      </VStack>
    </Card>
  );
}

function SourceClipsSection() {
  return (
    <Section variant="transparent" padding={0}>
      <VStack gap={5}>
        <VStack gap={2} maxWidth={760}>
          <Heading level={2}>Getting source clips</Heading>
          <Text type="large" color="secondary">
            Clip Compressor only opens files you already have. Use the
            community-maintained list to find an app for your platform, save a
            clip you have permission to use, then bring it back here.
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 220, max: 4 }} gap={4}>
          {WORKFLOW.map((step, index) => (
            <WorkflowStep
              key={step.title}
              index={index}
              title={step.title}
              description={step.description}
              icon={step.icon}
            />
          ))}
        </Grid>

        <Card padding={5}>
          <HStack gap={4} vAlign="center" wrap="wrap">
            <VStack gap={1} maxWidth={620}>
              <Heading level={3}>Start with the curated list</Heading>
              <Text type="supporting" color="secondary">
                awesome-video-downloaders indexes user-facing downloader apps
                for desktop and mobile. It is a community resource rather than
                an API, so a link may move if the list is renamed or archived.
              </Text>
            </VStack>
            <StackItem size="fill" />
            <Link
              href={CURATED_LIST_URL}
              isExternalLink
              hasUnderline
              weight="medium"
              label="Open awesome-video-downloaders in a new tab"
            >
              Browse awesome-video-downloaders
            </Link>
          </HStack>
        </Card>

        <VStack gap={2}>
          <Heading level={3}>Headline apps</Heading>
          <List hasDividers>
            {HEADLINE_APPS.map((app) => (
              <ListItem
                key={app.name}
                label={
                  <Link
                    href={app.href}
                    isExternalLink
                    hasUnderline
                    weight="medium"
                  >
                    {app.name}
                  </Link>
                }
                description={`${app.platforms} · ${app.description}`}
              />
            ))}
          </List>
        </VStack>

        <Card variant="muted" padding={4}>
          <HStack gap={3} vAlign="start">
            <Icon icon={ExclamationTriangleIcon} size="lg" color="warning" />
            <VStack gap={1}>
              <Heading level={3}>Use clips responsibly</Heading>
              <Text type="supporting" color="secondary">
                You are responsible for complying with each site&apos;s terms
                of service and the copyright and other laws where you live.
                Only download clips you have the right to use. This project
                links to third-party apps; it does not host, mirror, control,
                or endorse them.
              </Text>
            </VStack>
          </HStack>
        </Card>
      </VStack>
    </Section>
  );
}

function SampleClipsSection() {
  return (
    <Section variant="transparent" padding={0}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>Sample clips</Heading>
          <Badge variant="neutral" label="0" />
        </HStack>
        <Card>
          <EmptyState
            icon={<Icon icon={FilmIcon} size="lg" />}
            title="No sample clips yet"
            description="This build does not bundle sample footage. Download a clip you have the right to use, then load it here to inspect and compress it."
            headingLevel={3}
            actions={
              <Link
                href={CURATED_LIST_URL}
                isExternalLink
                hasUnderline
                weight="medium"
                label="Find a source clip in awesome-video-downloaders (opens in a new tab)"
              >
                Find a source clip
              </Link>
            }
          />
        </Card>
      </VStack>
    </Section>
  );
}

export default function VideoCompressorPage() {
  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider padding={6}>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>Clip Compressor</Heading>
              <Text type="large" color="secondary">
                Download, load, inspect, and compress a clip without uploading
                it.
              </Text>
            </VStack>
            <StackItem size="fill" />
            <Link
              href={CURATED_LIST_URL}
              isExternalLink
              hasUnderline
              weight="medium"
              label="Get source clips from awesome-video-downloaders (opens in a new tab)"
            >
              Get source clips
            </Link>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main" label="Clip compressor" padding={6}>
          <VStack gap={8} width="100%" maxWidth={1120}>
            <VideoPlayerSection />
            <Divider />
            <SourceClipsSection />
            <Divider />
            <SampleClipsSection />
            <Divider />
            <Text type="supporting" color="secondary">
              Clip Compressor never downloads, mirrors, or bundles a downloader.
              External links open in a new tab, and nothing is fetched when the
              page loads, so the page still renders if a third-party site is
              unreachable.
            </Text>
          </VStack>
        </LayoutContent>
      }
    />
  );
}

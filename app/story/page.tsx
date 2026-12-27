import type { Metadata } from 'next';

import StoryMode from '@/components/StoryMode';

/** Story mode (docs/specs/drive-story.md). */
export const metadata: Metadata = {
  title: 'Story',
  description: 'A robot is shot down over Mars, with a man’s memories and no name.',
};

export default async function StoryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; play?: string }>;
}) {
  // A sign-in that failed comes back here with ?error=…; the main menu opens it with ?play=1.
  const { error, play } = await searchParams;
  return <StoryMode error={Boolean(error)} play={play === '1'} />;
}

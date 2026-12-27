import type { Metadata } from 'next';

import StoryMode from '@/components/StoryMode';
import { isStep } from '@/lib/art/story';

/** Story mode (docs/specs/drive-story.md). */
export const metadata: Metadata = {
  title: 'Story',
  description: 'A robot is shot down over Mars, with a man’s memories and no name.',
};

export default async function StoryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; play?: string; from?: string }>;
}) {
  // A sign-in that failed comes back here with ?error=…; the main menu opens it with ?play=1.
  // ?from=… shows the story from that step on, and keeps nothing.
  const { error, play, from } = await searchParams;
  return (
    <StoryMode error={Boolean(error)} play={play === '1'} only={isStep(from) ? from : undefined} />
  );
}

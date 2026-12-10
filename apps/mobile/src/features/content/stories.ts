import type { Story } from '@/types/database';

/** Story şeridi: konuya göre grupla; okunmamış konular önce (Figma S1 notu: "okunmamışlar önce, okunanlar gri halka"). */
export function groupStories(stories: Story[], viewed: Set<string>) {
  const byTopic = new Map<string, Story[]>();
  for (const s of stories) byTopic.set(s.topic, [...(byTopic.get(s.topic) ?? []), s]);
  const groups = [...byTopic.entries()].map(([topic, list]) => ({
    topic,
    stories: list,
    unread: list.some((s) => !viewed.has(s.id)),
    firstUnread: list.find((s) => !viewed.has(s.id)) ?? list[0],
  }));
  return groups.sort((a, b) => (a.topic === 'forYou' ? -1 : b.topic === 'forYou' ? 1 : Number(b.unread) - Number(a.unread)));
}

/** B-18: bildirimden gelince açılacak hikâye — şerit sırasıyla ilk okunmamış (hepsi okunduysa ilk hikâye). */
export function nextUnreadStory(stories: Story[], viewed: Set<string>): Story | undefined {
  const groups = groupStories(stories, viewed);
  return groups.find((g) => g.unread)?.firstUnread ?? groups[0]?.firstUnread;
}

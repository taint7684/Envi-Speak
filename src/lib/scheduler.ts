import { createEmptyCard, fsrs, type Card } from "ts-fsrs";
import { orderEventsForReplay, type ReviewRatedEvent, type Rating } from "./replay";

const scheduler = fsrs({ enable_fuzz: false });

export function replaySchedule(events: readonly ReviewRatedEvent[]) {
  const cards = new Map<string, Card>();
  for (const event of orderEventsForReplay(events)) {
    const at = new Date(event.ts);
    const id = event.payload.sentence_id;
    const previous = cards.get(id) ?? createEmptyCard<Card>(at);
    cards.set(id, scheduler.next(previous, at, event.payload.rating).card);
  }
  return cards;
}

export function reflexRating(selected: Rating, latency: number | null): Rating {
  // Mới: 3 nút — 1=Chưa nhớ, 2=Còn chậm, 3=Bật ra; ánh xạ theo onset latency.
  if (selected === 1) return 1;
  if (selected === 2) return latency !== null && latency > 6000 ? 1 : 2;
  if (selected === 3) {
    if (latency === null) return 3;
    if (latency < 2000) return 4;
    if (latency < 4000) return 3;
    if (latency < 6000) return 2;
    return 1;
  }
  // Legacy: 4 nút cũ (selected === 4 = "Bật ra"/"Đã biết").
  if (latency !== null && latency > 6000) return 1;
  if (latency !== null && latency >= 4000) return 2;
  if (latency !== null && latency >= 2000) return 3;
  return selected;
}

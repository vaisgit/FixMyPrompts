type PromptEvent = 'prompt_rewrite_success' | 'prompt_copy';

export function trackPromptEvent(event: PromptEvent) {
  if (window.location.hostname !== 'fixmyprompts.com') return;
  const analytics = window as Window & { gtag?: (command: 'event', name: PromptEvent) => void };
  analytics.gtag?.('event', event);
}

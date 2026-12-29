export const promptExamples = [
  {
    id: 'rainbows',
    title: 'Explain how rainbows form',
    draft: 'Write a one-page explanation of how rainbows form.',
    revision: 'Explain how a rainbow forms to a curious 12-year-old in about one page. Walk through what happens when sunlight enters a raindrop, reflects inside it, and exits. Explain why the colors spread apart and why the sun is usually behind the observer. End with one simple analogy. Define unfamiliar terms as you use them.',
    note: 'Giving the reader an age and the explanation a sequence helps the AI pitch the science at the right level.',
    category: 'General',
  },
  {
    id: 'competitor-research',
    title: 'Compare competitors using sources',
    draft: 'Compare three scheduling apps for independent barbers.',
    revision: 'Compare three scheduling apps for a one-chair barbershop in the US. Make a table covering monthly pricing, text reminders, deposits, and whether clients need an account. Use official product or pricing pages and link to them. Date the comparison, mark anything you could not verify, and explain which app is best for a barber who wants to reduce no-shows.',
    note: 'The audience, criteria, and sourcing instructions make the comparison easier to verify and use.',
    category: 'Research',
  },
  {
    id: 'image-concept',
    title: 'Direct the composition of an AI image',
    draft: 'Draw a coffee cart on a rainy street.',
    revision: 'Create a vertical editorial illustration of a small coffee cart on a rainy city street at dusk. Frame the cart in the lower center, with an amber lamp reflected in the wet pavement and pedestrians suggested as soft silhouettes. Use a muted navy and warm ochre palette, a little paper texture, and a clear area at the top for a headline. Leave all signage blank.',
    note: 'Composition, lighting, and where to leave space give the image model more direction than a list of style adjectives.',
    category: 'Image Generation',
  },
] as const;

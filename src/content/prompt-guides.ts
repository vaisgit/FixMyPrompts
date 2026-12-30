type Guide = {
  path: string;
  intro: string;
  sections: { title: string; paragraphs: string[] }[];
  example: { draft: string; rewrite: string; note: string };
  sources: { label: string; href: string }[];
};

export const promptGuides: Guide[] = [
  {
    path: '/how-to-improve-ai-prompts',
    intro: 'When an AI answer misses the mark, look at what the model had to guess. Start with the job, add the details that change the answer, and say what you want back. A short prompt is fine when it already does those things.',
    sections: [
      {
        title: 'Give the AI a job it can finish',
        paragraphs: [
          'Start with a verb. Compare two options, explain an idea, draft an email, or pull action items from notes. “Help me with this document” leaves the model to choose the job for you.',
          'If you need several things, decide whether they belong in one answer. Asking for a summary and three questions can work together. Asking for research, a decision, and a finished proposal is easier to check in stages.',
        ],
      },
      {
        title: 'Add context that changes the answer',
        paragraphs: [
          'Say who the answer is for and what they need to do with it. An explanation for a first-time buyer needs different details from one for your finance team.',
          'Put source material below the instructions and label it, for example “Meeting notes.” When facts matter, tell the model what to do with gaps. “Mark unconfirmed dates as TBD” gives it a clear way to handle missing information.',
        ],
      },
      {
        title: 'Describe the result you want to use',
        paragraphs: [
          'Ask for the format you need next. A Slack update, a table with specific columns, and a paragraph for an email are different outputs. Specify length only if it helps the answer fit.',
          'If an example is easier than a description, include one short sample of the format or tone. Label it as an example so its facts stay separate from the material you want the AI to use.',
        ],
      },
      {
        title: 'Fix the part that went wrong',
        paragraphs: [
          'If the answer is generic, add an audience or a real constraint. If the format is wrong, name the sections or columns you need. If it guessed, give it a reliable source and say how to mark unknowns. Check important claims yourself.',
          'Try one change at a time when you can. If the rewrite adds details you never gave it, remove those details or mark them as assumptions before using it.',
        ],
      },
    ],
    example: {
      draft: 'Summarize these meeting notes.',
      rewrite: 'Turn the notes below into a Slack update for teammates who missed the meeting. Use three headings: Decisions, Next steps, and Open questions. Keep it under 150 words. If an action has no confirmed owner or due date, mark that field TBD. Use only information in the notes.',
      note: 'The rewrite gives the summary a reader and a destination. It also makes it possible to check whether every name and deadline came from the notes.',
    },
    sources: [
      { label: 'OpenAI’s ChatGPT prompting guide', href: 'https://help.openai.com/en/articles/10032626-prompt-engineering-best-practices-for-chatgpt' },
      { label: 'Anthropic’s Claude prompting guide', href: 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices' },
      { label: 'Google’s Gemini prompt design guide', href: 'https://ai.google.dev/gemini-api/docs/prompting-strategies' },
    ],
  },
  {
    path: '/ai-writing-prompts',
    intro: 'A writing prompt is a brief. Tell the AI who will read the piece, what it should do for them, and which details it must keep. If you already have a draft, say which parts you want edited.',
    sections: [
      {
        title: 'Name the reader and the occasion',
        paragraphs: [
          '“Write an email” leaves a lot open. Say whether the reader is a customer, a colleague, or someone hearing from you for the first time. Tell the model what the reader should know or do after reading.',
          'Give the facts the draft needs, such as a confirmed date or a promise you have already made. If you do not know something yet, ask for a placeholder you can fill later.',
        ],
      },
      {
        title: 'Show what you mean by tone',
        paragraphs: [
          'Words like friendly and professional can mean different things. Give the model one or two lines that sound right to you, or describe the writing plainly: use short sentences, lead with the news, and make the next step easy to spot.',
          'If you provide a sample, say which part to borrow. For example, “Follow the pace of the sample. Use the facts in my notes.” This helps when the sample and the new piece cover different subjects.',
        ],
      },
      {
        title: 'Set boundaries when asking for a rewrite',
        paragraphs: [
          'If you only need help with the opening, ask for two new openings. For a tighter edit, name the phrases, quotes, or numbers that should stay. Keep your original nearby so you can catch details that were dropped or changed.',
          'When the result feels generic, ask for one targeted revision. “Put the decision in the first line” is easier to act on than “make it sound more human.”',
        ],
      },
    ],
    example: {
      draft: 'Write an email to a customer about a delayed order.',
      rewrite: 'Draft an email to a customer whose order will ship Friday instead of Wednesday. Put the new date in the first sentence and apologize once. Tell them we will send tracking when the order ships. Keep it under 90 words. Use only these facts and leave the customer’s name as a placeholder.',
      note: 'The draft now has a clear first line, one promise, and the correct dates. Review those details before sending the email.',
    },
    sources: [
      { label: 'OpenAI on clarity, tone, and revision', href: 'https://help.openai.com/en/articles/10032626-prompt-engineering-best-practices-for-chatgpt' },
      { label: 'Anthropic on instructions and examples', href: 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices' },
      { label: 'Meta AI’s guide to effective prompts', href: 'https://ai.meta.com/learn/ai-basics/how-to-write-effective-ai-prompts-tips-and-examples/' },
    ],
  },
  {
    path: '/ai-image-prompts',
    intro: 'Describe the picture someone should be able to see. Start with the subject, where it sits in the frame, and what the light is doing. Add a style or reference image if it helps define the look.',
    sections: [
      {
        title: 'Describe the frame before the style',
        paragraphs: [
          'Decide how close the viewer is and where the main subject belongs. “A wide shot of a bicycle by the left edge of a shop window” gives the model a composition. If the image will carry a headline, say where to leave space.',
          'Then add the visual details that matter. “Soft light from a north-facing window” is more concrete than “beautiful lighting.” A few choices about light, color, or texture usually give you a clearer starting point than a string of style terms.',
        ],
      },
      {
        title: 'Use the generator’s controls for the canvas',
        paragraphs: [
          'Choose the aspect ratio where your tool lets you set it. A vertical cover and a wide banner need different room around the subject. Midjourney has an aspect ratio control, while other generators offer sizes or ratios in their own interfaces.',
          'If the image needs exact lettering, supply the exact words and where they should go. Check the spelling in the result. For text that has to be right, leaving room and adding it after generation is a useful option.',
        ],
      },
      {
        title: 'For an edit, say what should stay',
        paragraphs: [
          'When your tool accepts a reference or source image, make its job explicit. “Keep the mug and its handle as they are. Change the tabletop to light wood” describes a smaller edit than “make this look better.”',
          'If the first result is close, change one thing in the next request. Keep the useful parts of the frame while you adjust the light, the crop, or the background.',
        ],
      },
    ],
    example: {
      draft: 'Make an image for a coffee shop poster.',
      rewrite: 'Create a vertical poster image with a cream ceramic mug and a folded paper coffee bag on a dark wooden counter. Place both in the lower third, viewed from slightly above. Use soft morning light from the left and a plain warm gray wall. Leave the top third empty for a headline I will add later.',
      note: 'The edit tells the generator where to place the objects and why part of the frame needs to stay empty.',
    },
    sources: [
      { label: 'OpenAI’s image prompting guide', href: 'https://developers.openai.com/api/docs/guides/image-prompting' },
      { label: 'Google’s Gemini image generation guide', href: 'https://ai.google.dev/gemini-api/docs/image-generation' },
      { label: 'Midjourney’s aspect ratio guide', href: 'https://docs.midjourney.com/hc/en-us/articles/31894244298125-Aspect-Ratio' },
    ],
  },
  {
    path: '/ai-video-prompts',
    intro: 'A video prompt needs to say what changes over time. Think of a short clip as one shot. Decide what the viewer sees first, what moves, and how the shot ends.',
    sections: [
      {
        title: 'Describe the action and the camera separately',
        paragraphs: [
          '“A person walks past a shop” describes the action. “The camera stays across the street” describes how we see it. If you want a moving camera, say what it follows and where it stops.',
          'Keep the shot short enough for the action. If you need a person to enter a shop, order a drink, and leave with a cup, plan separate shots. You can join the clips once you have the moments you need.',
        ],
      },
      {
        title: 'Start from the frame you have',
        paragraphs: [
          'For text to video, describe the starting scene, then explain what happens. If you upload an image, it already supplies the subject and composition. Use your words for visible movement: a hand turns a page, a curtain lifts, or the camera pulls back.',
          'Choose duration and aspect ratio in the tool when those controls are available. If sound is important, check whether your model generates audio before you describe dialogue or room noise.',
        ],
      },
      {
        title: 'Change the motion first when a shot feels wrong',
        paragraphs: [
          'If a busy clip looks jumpy, simplify the action or hold the camera still. If the motion is hard to see, describe a physical change. “The tea rises to halfway up the cup” is easier to picture than “make the pour feel calming.”',
          'Check the start and end frames before spending another generation. A better reference frame can solve a composition problem more directly than adding more camera instructions.',
        ],
      },
    ],
    example: {
      draft: 'Make a cinematic video of someone pouring tea.',
      rewrite: 'One close shot from the side. A small white cup sits on a wooden table. A hand tilts a glass teapot and amber tea rises to halfway up the cup. The camera stays still. End with the cup in frame as the hand lifts the teapot away.',
      note: 'This gives the clip one action and a clear end. Set the clip length in your generator. FixMyPrompts rewrites the prompt text, which you can then paste into a video tool.',
    },
    sources: [
      { label: 'Google’s video generation best practices', href: 'https://docs.cloud.google.com/gemini/platform/models/video/best-practice' },
      { label: 'Runway’s text-to-video guide', href: 'https://help.runwayml.com/hc/en-us/articles/47313737321107-Text-to-Video-Prompting-Guide' },
      { label: 'Runway’s image-to-video guide', href: 'https://help.runwayml.com/hc/en-us/articles/48324313115155-Image-to-Video-Prompting-Guide' },
    ],
  },
];

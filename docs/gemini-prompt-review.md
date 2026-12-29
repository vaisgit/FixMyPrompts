# Gemini prompt review

## What was dated

The live rules limited every rewrite to 500 characters, asked the model to add detail in all cases, and used generic instructions that could invent unsupported facts or over-structure simple requests. System instructions and the user's prompt were concatenated as one user message. JSON mode was requested without a response schema.

## Changes made

- Keep `gemini-2.5-flash-lite` for this existing project. Google's current Gemini API docs say it is not deprecated and has no announced shutdown date, but access is limited to projects that actively used 2.5 models in the past. That describes why we should preserve the current model while keeping the model configurable for a future migration.
- Move product behavior to Gemini's `systemInstruction` field and send the user's prompt separately as the user content.
- Use a JSON schema with one required `improvedPrompt` string rather than relying on a prose-only JSON request.
- Remove the arbitrary 500-character cap. Preserve intent and supplied facts, add specificity only where it helps, and avoid invented product claims, generic padding, and unnecessary section templates.
- Update category guidance to adapt to writing, research, problem solving, and image-generation prompts without forcing a fixed structure.
- Replace the evaluator's fixed 50–250 character preference and “varied wording” criterion with material criteria for clarity, context, constraints, and output format.
- Reduce the generation output cap to 2,048 tokens and use a moderate temperature. These are starting settings; compare real prompts and success rates before tuning further.

## Validation needed

Before this Worker is promoted, run a small fixed set of representative prompts (sales pitch, resume, image generation, factual research, and a prompt with a supplied constraint). Compare clarity, preservation of intent, unsupported additions, output shape, latency, and token usage against the currently deployed Worker. Do this using an isolated staging Gemini project/API key. Do not use the production key for staging traffic.

## References

- [Gemini prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- [System instructions](https://ai.google.dev/gemini-api/docs/system-instructions)
- [Structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini models](https://ai.google.dev/gemini-api/docs/models)
- [Gemini deprecations](https://ai.google.dev/gemini-api/docs/deprecations)

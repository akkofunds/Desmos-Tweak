# endgame.

Unified AI chat with the original cinematic introduction. Deploy to Vercel (framework Other, no build command, default root/output). GitHub Pages cannot run the API.

## Setup
1. Create a Vercel project importing this repository.
2. Set ENDGAME_ACCESS_TOKEN to a long random private password in project Environment Variables.
3. Add OPENROUTER_API_KEY from https://openrouter.ai/settings/keys, optionally GROQ_API_KEY from https://console.groq.com/keys and GEMINI_API_KEY from https://aistudio.google.com/apikey. Keep provider accounts on free tiers; direct provider requests are not inherently free if billing is enabled. Never commit keys.
4. Redeploy, enter the intro, click API access, enter your private password. Models load automatically.

OpenRouter catalog filters zero-price :free models; auto can fall back to configured direct providers. Direct provider model IDs may change. Compare sends two requests and consumes both quotas. Local history is stored in this browser; do not use on shared devices for sensitive chats. Provider privacy policies apply. Responses are currently non-streaming; usage enforcement is at provider level. No public multi-user auth or cloud history. Intended for personal use. No live provider or browser testing performed.

## NVIDIA NIM
Set `NVIDIA_API_KEY` in Vercel and redeploy. Auto prioritizes Nemotron 3.5 Super VL, with other configured NIM models and OpenRouter fallback. Model access depends on the NVIDIA account; the hosted developer catalog is for prototyping and is not guaranteed unlimited. HTTP 429 skips further attempts on the same provider for that request. NVIDIA usage is not included in the OpenRouter daily counter. No keys are committed.


## Desmos-Tweak hosting
Endgame lives at `/endgame/`. Configure `ENDGAME_ACCESS_TOKEN` and provider keys in this project's own Vercel environment. Existing projects do not share environment variables. The calculator links to this separate branded workspace; browser Back returns to the calculator. The optional `endgame.open` expression shortcut uses the selected expression and may depend on the bundled calculator's input behavior.

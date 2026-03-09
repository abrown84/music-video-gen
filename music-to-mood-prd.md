# Product Requirements Document (PRD)

## Product: Music‑to‑Mood Image Generator
**Version:** v0.1  
**Date:** 2025‑08‑16

## 1. Product summary
A cross‑platform app that listens to a song and generates images that match the mood of the audio. Works with uploaded files and live microphone input. Produces a single still, a timed storyboard, or a realtime slideshow.

## 2. Goals
- Translate audio mood into compelling visuals with minimal user input.
- Low latency preview for creative flow.
- Stable and coherent imagery over time.
- Safe, private handling of user audio.

### Non‑goals
- Full music transcription.
- Video editing suite.
- Social network features in MVP.

## 3. Success metrics (MVP → V1 targets)
- Time to first preview image: < 6 s on mid‑range GPU; < 10 s on CPU.
- Realtime slideshow update cadence: 1 frame every 2–4 s.
- Session completion rate (preview → save): ≥ 40%.
- User‑rated match quality (1–5): mean ≥ 3.8.
- Crash‑free sessions: ≥ 99.5%.

## 4. Users and jobs to be done
**Creators:** musicians, editors, content makers. Need fast mood‑matched art for covers, thumbnails, reels.  
**Fans:** want a visualizer for listening sessions.  
**Marketers:** need on‑brand, on‑mood visuals from reference tracks.

## 5. Top scenarios
1) Upload a song, auto‑generate 6 mood‑matched stills, pick one, export 1:1 for a cover.  
2) Live listen from mic, render a slideshow that shifts at chorus/verse boundaries.  
3) Batch: drop a playlist, get a storyboard per track with captions.

## 6. Feature scope
### MVP
- Ingest: file upload (mp3, wav, m4a up to 15 min), microphone capture.
- Analysis: audio embeddings, zero‑shot emotion scoring, valence/arousal, tempo and section change detection.
- Prompt engine: map top emotions to prompt templates, palettes, and motifs; seed control and coherence settings.
- Generation: still image (SDXL or API), optional 6‑panel storyboard; slideshow mode with EMA smoothing.
- UI: simple player, preview grid, palette toggle, save/export (PNG, JPG), aspect ratios (1:1, 9:16, 16:9, 4:5).
- Privacy: local pre‑processing toggle, delete on demand.

### V1
- Style packs and brand palettes.
- Multi‑prompt timeline editor per section (intro, verse, chorus, bridge).
- Basic captioning from audio mood text.
- Project saves, share links, watermark.

### V2
- Video out with pan/zoom and camera moves.
- Fine‑tune lightweight LoRA per user style pack.
- Collab and comments.

## 7. Constraints and assumptions
- Use zero‑shot audio→text embeddings to avoid model training.
- Image generation runs on hosted GPUs via API; fallback to CPU with slower previews.
- No copyrighted audio redistribution; analysis only.

## 8. UX requirements
- One‑screen flow: Import → Analyze → Previews.
- Show mood tags, confidence bars, and palette chip per preview.
- Controls: style pack, seed lock, intensity (subtle ↔ bold), coherence (stable ↔ dynamic).
- Slideshow shows change only when top mood delta > threshold.
- Accessibility: keyboard first, captions for states, WCAG AA contrast.

## 9. Experience flows
### A) Upload to stills
1) User uploads file.
2) System analyzes and shows top 3 tags, palette, and 6 image previews.
3) User selects, tweaks seed/intensity, exports.

### B) Live slideshow
1) User starts mic capture.
2) System updates tag stack every 2 s, regenerates only on section change or significant mood shift.
3) User saves best frames.

## 10. Prompt system
Template: `{primary_emotion}, {energy} mood, {palette} colors, {visual_motifs}, cinematic lighting, high detail`

Emotion label set (initial 20): uplifting, melancholic, energetic, calm, dark, romantic, epic, nostalgic, tense, dreamy, triumphant, bittersweet, eerie, playful, gritty, contemplative, hopeful, somber, euphoric, mysterious.

Palette map and motif map define 1–2 color hints and 1 visual anchor per emotion. Intensity slider scales adjective strength and adds texture terms.

## 11. Audio analysis spec
- Chunk size: 2–5 s with 50% overlap.
- Embeddings: CLAP HTS‑AT or MERT; L2‑normalized.
- Text side: same model text tower; cosine similarity to label set.
- Valence/arousal: small regressor on top of embeddings (optional).
- Beat and section: onset strength + novelty curve; mark change points.
- Smoothing: exponential moving average on label probabilities; hysteresis to avoid flicker.

## 12. Generation spec
- Engine: SDXL via hosted API (or interchangeable provider).
- Seed control: per timeline segment.
- Consistency: carry negative prompts to avoid drift; keep composition tokens stable across segments.
- Aspect ratio: map to composition tokens (portrait, landscape, square).

## 13. Architecture
Client (Web, desktop, mobile) → API (FastAPI) → Workers (audio, prompt, image) → Object storage (images) → DB (jobs, presets, telemetry).

Services:
- `/analyze` POST audio chunk → mood tags + scores.
- `/generate` POST prompt → image URL.
- `/slideshow` WebSocket → streaming prompts and images.

Infra:
- Queue (Redis or Cloud Tasks), GPU workers (A10/A100), CDN for assets.

## 14. Data model (simplified)
- `User(id, email, plan, created_at)`
- `Project(id, user_id, name, mode, created_at)`
- `AudioAsset(id, project_id, source, duration_s, sr, hash)`
- `AnalysisWindow(id, project_id, t_start, t_end, top_tags, scores_json, valence, arousal)`
- `PromptSegment(id, project_id, t_start, t_end, prompt_text, seed, palette_id)`
- `ImageAsset(id, segment_id, url, ar, provider, meta_json)`
- `Preset(id, user_id, name, style_pack_json)`
- `Event(id, user_id, type, ts, meta_json)`

## 15. Performance and SLAs
- `/analyze` 5 s audio chunk: P50 < 400 ms on GPU, P95 < 900 ms.
- `/generate` 1024×1024 still: P50 < 4 s, P95 < 9 s.
- Uptime: 99.9% monthly.

## 16. Privacy, security, compliance
- Default: store embeddings and prompts; audio deleted after processing unless user saves project.
- User‑level delete all data.
- Signed URLs for assets; TLS 1.2+.
- COPPA not targeted; 13+.
- Content filters and safe‑prompting.

## 17. Telemetry and analytics
- Match quality rating per output.
- Time to preview, retries, cancellation rate.
- Top emotions per genre proxy (if provided by user).
- A/B on palette and prompt strategies.

## 18. Risks and mitigations
- **Latency:** batch and cache text features; warm GPU pool.
- **Flicker:** EMA + hysteresis; regenerate only on section change.
- **Mismatch:** allow quick manual tag override and style packs.
- **Copyright:** analysis‑only, clear ToS; do not expose audio downloads.
- **Cost:** adaptive quality; limit frames per minute on free tier.

## 19. Rollout plan
- Private alpha: web only, file upload, stills.
- Beta: add slideshow and mic input.
- V1: style packs, timeline editor, exports.

## 20. Acceptance criteria (MVP)
- Upload a 3–5 min song and receive at least 6 distinct previews within 10 s on a mid‑range GPU.
- Live slideshow updates at least every 4 s on sustained playback with coherent transitions.
- Export PNG at 1:1, 9:16, 16:9.
- Delete project removes audio and derived data.
- Crash‑free rate ≥ 99.5% over 1,000 sessions.

## 21. Open questions
- Do we include negative prompts by default per emotion?
- Do users want lyric‑aware modes? Requires text pipeline.
- Do we support local‑only processing for desktop app?

## 22. Appendix: API sketches
**POST /analyze**  
Input: audio bytes or chunk URL, chunk_id, project_id.  
Output: `{chunk_id, tags:[{name,score}], valence, arousal, section_change:bool}`

**POST /generate**  
Input: `{prompt, ar, seed, provider}`  
Output: `{image_url, meta}`

**WS /slideshow**  
Messages: `ANALYSIS`, `PROMPT`, `IMAGE_READY` with timestamps.

## 23. Appendix: Prompt resources
- Template library per emotion with intensity scales 1–5.
- Palette definitions as 2–3 color phrases and hex triplets for UI only.

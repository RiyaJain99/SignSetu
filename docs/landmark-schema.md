# Landmark JSON schema (v1)

Shared by the web app (`app/src/lib/types.ts`) and the Python tools (`tools/extract_landmarks.py`).
Change both together.

```json
{
  "schema": 1,
  "gloss": "mother",
  "kind": "reference",          // or "attempt"
  "source": "ISLRTC video URL / file name / webcam",
  "handedness": "right",        // signer's dominant hand
  "mirrored": false,            // stored frames are always unmirrored
  "fps": 30,
  "frames": [
    { "t": 0, "pose": [[x, y, z], ...33], "lh": [[x, y, z], ...21] | null, "rh": [[x, y, z], ...21] | null }
  ]
}
```

- Coordinates are MediaPipe normalised image coordinates (x, y in 0..1, z relative depth).
- `lh` / `rh` are the signer's own left / right hand (MediaPipe convention), not the image side.
- Face mesh is not stored; location checks use the pose face points (nose, eyes, mouth).
- `app/src/lib/normalize.ts` converts a recording into body-relative coordinates
  (origin = shoulder midpoint, unit = shoulder width, dominant hand always mapped to the right-hand layout)
  and trims idle frames at the start and end.

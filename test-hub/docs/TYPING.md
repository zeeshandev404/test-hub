# Typing Measurement Rules

One documented rule set, implemented in `packages/shared` (`typingMetrics`) and recomputed server-side on submission so scores cannot be forged from the browser.

- **WPM** = (correct characters ÷ 5) ÷ elapsed minutes. A "word" is the standard 5 characters including spaces.
- **Gross WPM** = (all typed characters ÷ 5) ÷ minutes (shown in API responses).
- **Accuracy** = correct characters ÷ typed characters × 100, compared position-by-position against the passage.
- **Correct/incorrect words** compare whitespace-separated words at the same position.
- Urdu uses the same rules on Unicode characters with a right-to-left interface.
- Personal best is the highest WPM across saved attempts in that language; the leaderboard keeps each user's best attempt.

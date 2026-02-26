# Smart Emotional State Simulator 🌌
**Tournament Edition**

AuraSim is a world-class, single-page web application designed to track user input behaviors—like mouse aggression, click frequency, and typing patterns—to calculate and visualize a live **Mood Stability Score**. Built purely with HTML, CSS, and Vanilla JavaScript, it features an ultra-premium "deep space" UI with advanced glassmorphism and dynamic state-driven animations.

---

## ✨ Core Features

### 1. Advanced Biometric Event Tracking
The core engine (`EventTracker` class) silently listens to the DOM to interpret user behavior:
* **Frantic Clicks**: Detects >10 clicks within 5 seconds `(-15 Frustration)`.
* **Aggressive Mouse Movement**: Calculates pixel distance over time to detect high-speed, high-acceleration jerks `(-10 Stress)`.
* **Fast Typing Bursts**: Tracks keystrokes to detect frantic typing (>12 keys in 2s) `(-5 Stress)`.
* **Long Key Holds**: Spots sustained tension (>600ms hold on a single key) `(-5 Stress)`.
* **Calm Interactions**: Rewards smooth, stress-free interaction over a 10-second rolling window `(+10 Calm)`.
* **Idle Detection**: Penalizes complete inactivity lasting 60 seconds `(-5 Stress)`.

### 2. Live State Engine & Mood Levels
The `MoodEngine` class manages the state strictly between `0` and `100` (starting at `50`). The UI and color palette shift dramatically based on these thresholds:
* **0–20 (Overstimulated)**: Aggressive **Red** 🔴, rapid pulsing animations.
* **21–40 (Frustrated)**: Warning **Orange** 🟠, erratic morphing.
* **41–60 (Neutral)**: Dynamic **Yellow** 🟡, smooth balanced morphing.
* **61–80 (Calm)**: Serene **Green** 🟢, perfect slow circles.
* **81–100 (Deep Focus)**: Radiant **Light Blue** 🔵, minimized pulsing, sharp focus modes.

### 3. Ultra-Premium "Tournament" UI
* **Morphing Entity Stage**: A complex, multi-layered CSS blob that acts as a living avatar of the user's mood. It spins, breathes, and morphs uniquely for every emotional state, accompanied by floating CSS particles.
* **SVG Gradient Energy Ring**: The traditional progress bar is replaced by a glow-filtered SVG ring that transitions between dynamic gradient stops based on the current mood.
* **Cinematic Deep Space Theme**: Floating radial gradient orbs (`blur(90px)`) orbit the background behind heavy glassmorphism panels (`backdrop-filter: blur(30px)`).

### 4. Pro-Level Analytics & Extras
* **Real-time Charting**: Integrates `Chart.js` with borderless gridlines and glowing tooltips to map emotional volatility continuously. 
* **Advanced AI Mood Prediction**: A sophisticated weighted moving average algorithm that analyzes score velocity, frequency, and intensity of stimuli. It predicts the **exact Next Mood State** (e.g., "Next Outcome: Calm") along with a dynamically calculated **Confidence Score (%)**.
* **Telemetry Extraction**: Export the entire session's event history (with exact IDs, timestamps, and impacts) instantly to a `.json` file.
* **Adaptive Theme Engine**: Instantly toggle between the deep space Dark Mode and a crisp, professional Light Mode.

---

## 🛠️ Architecture

* `index.html`: The structural DOM utilizing semantic tags and a responsive CSS Grid "Bento Box" layout tailored for dashboards.
* `style.css`: 900+ lines of custom CSS featuring extensive use of custom CSS Variables (`--var`), `backdrop-filter` limits, 3D `perspective` hover tilts, and complex `@keyframes`. 
* `app.js`: Vanilla Object-Oriented JavaScript separated into three distinct modules:
  * `MoodEngine`: Handles score math, history, and the Observer pattern notification system.
  * `EventTracker`: Binds DOM listeners, calculates time deltas, and throttles event spam.
  * `UIController`: Binds the engine to the DOM, updating the Chart, the SVG ring, and the DOM text securely.

---

## 🚀 How to Run
There is no build step or package installation required. 
Simply open `index.html` in any modern web browser.

1. **Test Stress**: Jerk your mouse back and forth rapidly over the screen.
2. **Test Calm**: Move the mouse smoothly and very slowly for exactly 10 seconds.
3. **Test Frustration**: Click anywhere rapidly 10 times in a row.
4. Watch the UI (the chart, the entity blob, the prediction badge, and the ring) react instantly.

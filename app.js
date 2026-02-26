// Core Utility
const clamp = (num, min, max) => Math.min(Math.max(num, min), max);

// Mood Engine class manages the application state
class MoodEngine {
    constructor() {
        this.score = 50;
        this.events = [];
        this.listeners = [];
    }

    // Subscribe to state changes
    subscribe(callback) {
        this.listeners.push(callback);
    }

    // Notify listeners
    notify() {
        this.listeners.forEach(cb => cb(this.score, this.events[0], this.events));
    }

    addEvent(name, impact, type) {
        // Prevent duplicate events in quick succession (spam prevention logic mostly handled in Tracker)
        if (this.events.length > 0) {
            const lastEvent = this.events[0];
            if (lastEvent.name === name && (Date.now() - lastEvent.timestamp < 2000)) {
                return; // Ignore rapid duplicates of the identical event
            }
        }

        this.score = clamp(this.score + impact, 0, 100);

        const eventObj = {
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            timestamp: Date.now(),
            name,
            impact,
            type // 'stress', 'calm', 'frustration'
        };

        // Add to beginning of array
        this.events.unshift(eventObj);

        // Keep only last 50 events in memory
        if (this.events.length > 50) this.events.pop();

        this.notify();
    }

    reset() {
        this.score = 50;
        this.events = [{
            id: 'init',
            timestamp: Date.now(),
            name: 'Simulation Reset',
            impact: 0,
            type: 'neutral'
        }];
        this.notify();
    }

    predictNextMood() {
        if (this.events.length < 5) return { score: this.score, confidence: 50, label: 'Stable' };

        // Use a simple weighted moving average of impacts
        // Newer events have more weight (0.4 for most recent down to 0.1)
        const weights = [0.4, 0.25, 0.15, 0.1, 0.1];
        let weightedImpact = 0;
        let recentEvents = this.events.slice(0, 5);

        recentEvents.forEach((event, i) => {
            weightedImpact += event.impact * (weights[i] || 0.05);
        });

        // Consider the frequency (time between last 5 events)
        const timeSpan = (this.events[0].timestamp - this.events[4].timestamp) || 1000;
        const frequencyMultiplier = clamp(10000 / timeSpan, 0.5, 3.0);

        const prediction = clamp(this.score + (weightedImpact * frequencyMultiplier), 0, 100);

        // Confidence drops if we have very high volatility or very few events
        let volatility = recentEvents.reduce((acc, ev) => acc + Math.abs(ev.impact), 0) / 5;
        const confidence = clamp(90 - (volatility * 2) - (this.events.length < 10 ? 20 : 0), 30, 98);

        // Helper to get state from score (reusing logic or hardcoding simplified version)
        const getLabel = (s) => {
            if (s <= 20) return 'Overstimulated';
            if (s <= 40) return 'Frustrated';
            if (s <= 60) return 'Neutral';
            if (s <= 80) return 'Calm';
            return 'Deep Focus';
        };

        return {
            score: Math.round(prediction),
            confidence: Math.round(confidence),
            label: getLabel(prediction)
        };
    }
}

// Event Tracker monitors DOM events
class EventTracker {
    constructor(moodEngine) {
        this.engine = moodEngine;

        // Configs
        this.idleTimeoutMs = 60000;
        this.calmCheckIntervalMs = 10000;

        // State
        this.lastActionTime = Date.now();
        this.idleTimer = null;
        this.calmTimer = null;
        this.stressEventOccurred = false;

        // Typing tracking
        this.activeKeys = new Map();
        this.keyStrokes = []; // timestamps

        // Mouse tracking
        this.mousePoints = [];

        // Click tracking
        this.clickTimestamps = [];

        this.initListeners();
        this.startTimers();
    }

    actionSpotted() {
        this.lastActionTime = Date.now();
        this.resetIdleTimer();
    }

    stressSpotted() {
        this.stressEventOccurred = true;
    }

    initListeners() {
        // Keyboard bounds
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Mouse bounds
        window.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('click', (e) => this.handleClick(e));
    }

    handleKeyDown(e) {
        // Only track meaningful keys
        if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;

        this.actionSpotted();

        // Map key press
        this.activeKeys.set(e.code, Date.now());

        // Track typing bursts
        const now = Date.now();
        this.keyStrokes.push(now);
        // Clean old keystrokes (> 2 seconds ago)
        this.keyStrokes = this.keyStrokes.filter(t => now - t < 2000);

        // Fast burst logic (> 12 keys in 2 seconds implies frantic typing)
        if (this.keyStrokes.length >= 12) {
            this.engine.addEvent('Fast Typing Burst', -5, 'stress');
            this.stressSpotted();
            this.keyStrokes = []; // clear to debounce
        }
    }

    handleKeyUp(e) {
        if (!this.activeKeys.has(e.code)) return;

        const pressTime = this.activeKeys.get(e.code);
        const duration = Date.now() - pressTime;
        this.activeKeys.delete(e.code);

        // Long hold implies stress/tension (e.g. > 600ms on a regular key)
        if (duration > 600) {
            this.engine.addEvent('Long Key Hold', -5, 'stress');
            this.stressSpotted();
        }
        this.actionSpotted();
    }

    handleMouseMove(e) {
        this.actionSpotted();
        const now = Date.now();

        this.mousePoints.push({ x: e.clientX, y: e.clientY, t: now });
        this.mousePoints = this.mousePoints.filter(p => now - p.t < 1000); // keep last 1 second

        if (this.mousePoints.length >= 3) {
            // Find recent points
            const p1 = this.mousePoints[this.mousePoints.length - 3];
            const p2 = this.mousePoints[this.mousePoints.length - 2];
            const p3 = this.mousePoints[this.mousePoints.length - 1];

            // Speed = dist / time
            const dist1 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const time1 = p2.t - p1.t || 1;
            const speed1 = dist1 / time1;

            const dist2 = Math.hypot(p3.x - p2.x, p3.y - p2.y);
            const time2 = p3.t - p2.t || 1;
            const speed2 = dist2 / time2;

            // Accel = change in speed / time
            const accel = (speed2 - speed1) / time2;

            // Thresholds
            if (speed2 > 2.5 && accel > 0.1) {
                // Throttle event reporting heavily to prevent cascade
                if (!this.lastMouseAggression || (now - this.lastMouseAggression > 2000)) {
                    this.engine.addEvent('Aggressive Mouse Movement', -10, 'stress');
                    this.stressSpotted();
                    this.lastMouseAggression = now;
                }
            }
        }
    }

    handleClick(e) {
        this.actionSpotted();
        const now = Date.now();

        this.clickTimestamps.push(now);
        // keep clicks from last 5 seconds
        this.clickTimestamps = this.clickTimestamps.filter(t => now - t < 5000);

        if (this.clickTimestamps.length >= 10) {
            this.engine.addEvent('Frantic Clicks', -15, 'frustration');
            this.stressSpotted();
            this.clickTimestamps = []; // debounce
        }
    }

    startTimers() {
        this.resetIdleTimer();

        if (this.calmTimer) clearInterval(this.calmTimer);

        // Calm timer evaluates every 10 seconds
        this.calmTimer = setInterval(() => {
            const now = Date.now();
            const timeSinceAction = now - this.lastActionTime;

            // If active in last 10s, but NO stress events triggered -> Calm Interaction
            if (timeSinceAction < 10000 && !this.stressEventOccurred) {
                this.engine.addEvent('Calm Interaction', 10, 'calm');
            }

            // Reset stress tracker for next interval
            this.stressEventOccurred = false;
        }, this.calmCheckIntervalMs);
    }

    resetIdleTimer() {
        if (this.idleTimer) clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(() => {
            this.engine.addEvent('Idle detected (60s)', -5, 'stress');
            this.startTimers(); // Start waiting for another idle
        }, this.idleTimeoutMs);
    }
}

// UI Controller manages the DOM visualization
class UIController {
    constructor(moodEngine) {
        this.engine = moodEngine;

        // Elements
        this.scoreEl = document.getElementById('score');
        this.stateLabelEl = document.getElementById('state-label');
        this.moodBlobEl = document.getElementById('mood-blob');
        this.indicatorDescEl = document.getElementById('indicator-desc');
        this.progressRing = document.querySelector('.ring-fill');
        this.eventListEl = document.getElementById('event-list');
        this.eventCountEl = document.getElementById('event-count');
        this.aiPredictionEl = document.getElementById('ai-prediction');
        this.themeToggleBtn = document.getElementById('theme-toggle');

        // Chart
        this.ctx = document.getElementById('scoreChart').getContext('2d');
        this.chartData = {
            labels: [],
            datasets: [{
                label: 'Mood Score',
                data: [],
                borderColor: '#6366f1',
                tension: 0.4,
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                backgroundColor: 'rgba(99, 102, 241, 0.1)'
            }]
        };
        this.initChart();
        this.initButtons();

        // Bind to engine
        this.engine.subscribe((score, latestEvent, allEvents) => this.render(score, latestEvent, allEvents));

        // Initial render trigger
        this.engine.reset();
    }

    initChart() {
        // Chart config with custom dark-mode friendly theme
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
        const textColor = isDark ? '#94a3b8' : '#6b7280';

        Chart.defaults.color = textColor;
        Chart.defaults.font.family = "'JetBrains Mono', monospace";
        Chart.defaults.font.size = 10;

        this.chart = new Chart(this.ctx, {
            type: 'line',
            data: this.chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        min: 0,
                        max: 100,
                        grid: { color: gridColor, drawBorder: false },
                        border: { display: false }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { maxTicksLimit: 8 },
                        border: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleFont: { family: "'Outfit', sans-serif" },
                        bodyFont: { family: "'JetBrains Mono', monospace" }
                    }
                },
                elements: {
                    line: { tension: 0.4 }
                },
                animation: {
                    duration: 400,
                    easing: 'easeOutQuart'
                }
            }
        });

        // Add history interval to push regular updates
        setInterval(() => {
            const timeLabel = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
            this.chartData.labels.push(timeLabel);
            this.chartData.datasets[0].data.push(this.engine.score);

            // Keep length manageable
            if (this.chartData.labels.length > 30) {
                this.chartData.labels.shift();
                this.chartData.datasets[0].data.shift();
            }

            this.chart.update();
        }, 2000);
    }

    initButtons() {
        document.getElementById('btn-reset').addEventListener('click', () => {
            this.engine.reset();
            // clear chart data
            this.chartData.labels = [];
            this.chartData.datasets[0].data = [];
            this.chart.update();
        });

        document.getElementById('btn-export').addEventListener('click', () => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.engine.events, null, 2));
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", "session_export_" + Date.now() + ".json");
            document.body.appendChild(downloadAnchorNode); // required for firefox
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
        });

        this.themeToggleBtn.addEventListener('click', () => {
            const html = document.documentElement;
            if (html.getAttribute('data-theme') === 'dark') {
                html.setAttribute('data-theme', 'light');
            } else {
                html.setAttribute('data-theme', 'dark');
            }

            // Update chart grid
            const isDark = html.getAttribute('data-theme') === 'dark';
            this.chart.options.scales.y.grid.color = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
            Chart.defaults.color = isDark ? '#94a3b8' : '#6b7280';
            this.chart.update();
        });
    }

    determineMoodState(score) {
        if (score <= 20) return { label: 'Overstimulated', class: 'overstimulated', desc: 'High stress levels detected.' };
        if (score <= 40) return { label: 'Frustrated', class: 'frustrated', desc: 'Signs of agitation present.' };
        if (score <= 60) return { label: 'Neutral', class: 'neutral', desc: 'Balanced and responsive.' };
        if (score <= 80) return { label: 'Calm', class: 'calm', desc: 'Relaxed and steady interactions.' };
        return { label: 'Deep Focus', class: 'focus', desc: 'Optimal flow state achieved.' };
    }

    updateRing(score, maxScore = 100) {
        const radius = this.progressRing.r.baseVal.value;
        const circumference = radius * 2 * Math.PI;

        this.progressRing.style.strokeDasharray = `${circumference} ${circumference}`;
        const offset = circumference - (score / maxScore) * circumference;
        this.progressRing.style.strokeDashoffset = offset;
    }

    render(score, latestEvent, allEvents) {
        // UI Updates
        this.scoreEl.innerText = score;

        const state = this.determineMoodState(score);
        this.stateLabelEl.innerText = state.label;

        this.moodBlobEl.className = `mood-entity ${state.class}`;
        this.indicatorDescEl.innerText = state.desc;

        // Color transition logic for ring
        this.progressRing.style.stroke = `url(#ringGrad)`;

        const gradStops = document.querySelectorAll('#ringGrad stop');
        let c1 = `var(--mood-${state.class})`; // Fallback pseudo logic
        let c2 = c1;

        if (state.class === 'focus') { c1 = '#0ea5e9'; c2 = '#0284c7'; } // Light Blue
        if (state.class === 'calm') { c1 = '#10b981'; c2 = '#059669'; } // Green
        if (state.class === 'neutral') { c1 = '#eab308'; c2 = '#ca8a04'; } // Yellow
        if (state.class === 'frustrated') { c1 = '#f97316'; c2 = '#ea580c'; } // Orange
        if (state.class === 'overstimulated') { c1 = '#ef4444'; c2 = '#dc2626'; } // Red

        document.documentElement.style.setProperty('--ring-color-1', c1);
        document.documentElement.style.setProperty('--ring-color-2', c2);

        this.updateRing(score);

        // Events Log
        this.eventCountEl.innerText = allEvents.length.toString().padStart(3, '0');
        this.renderEventLog(allEvents.slice(0, 10)); // just show last 10 in UI

        // AI Prediction Update
        const prediction = this.engine.predictNextMood();
        const predText = this.aiPredictionEl.querySelector('.text');

        if (allEvents.length < 5) {
            predText.innerText = 'Analyzing Biometrics...';
            return;
        }

        const moodClass = prediction.label.toLowerCase().replace(' ', '');
        predText.innerHTML = `Next Outcome: <span style="font-weight:700; color:var(--grad-${moodClass})">${prediction.label}</span> (${prediction.confidence}% Conf.)`;

        // Pulse the icon if confidence is high
        const spark = this.aiPredictionEl.querySelector('.spark-icon');
        spark.style.animation = prediction.confidence > 80 ? 'pulse 0.5s infinite' : 'pulse 2s infinite';

        if (prediction.score > score + 5) {
            this.aiPredictionEl.style.borderColor = 'rgba(16, 185, 129, 0.4)';
        } else if (prediction.score < score - 5) {
            this.aiPredictionEl.style.borderColor = 'rgba(239, 68, 68, 0.4)';
        } else {
            this.aiPredictionEl.style.borderColor = 'var(--surface-border)';
        }
    }

    renderEventLog(topEvents) {
        this.eventListEl.innerHTML = '';

        topEvents.forEach(e => {
            const timeStr = new Date(e.timestamp).toLocaleTimeString([], { hour12: false });

            let icon = '<i class="ph ph-lightning"></i>';
            let impactClass = 'impact-negative';
            let impactSign = '-';

            if (e.type === 'calm') {
                icon = '<i class="ph ph-wind"></i>';
                impactClass = 'impact-positive';
                impactSign = '+';
            } else if (e.type === 'frustration') {
                icon = '<i class="ph ph-warning-circle"></i>';
            } else if (e.type === 'neutral') {
                icon = '<i class="ph ph-arrows-clockwise"></i>';
                impactClass = '';
                impactSign = '';
            }

            const li = document.createElement('li');
            li.className = 'event-item';

            li.innerHTML = `
                <div class="event-detail">
                    <div class="icon-box">${icon}</div>
                    <div class="event-text">
                        <span class="event-title">${e.name}</span>
                        <span class="event-time">${timeStr}</span>
                    </div>
                </div>
                <div class="event-impact ${impactClass}">
                    ${impactSign}${Math.abs(e.impact)}
                </div>
            `;
            this.eventListEl.appendChild(li);
        });
    }
}

// Bootstrapping the application
window.addEventListener('DOMContentLoaded', () => {
    const moodEngine = new MoodEngine();
    const eventTracker = new EventTracker(moodEngine);
    const uiController = new UIController(moodEngine);
});

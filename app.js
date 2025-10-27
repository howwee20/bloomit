document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const sobrietyClock = document.getElementById('sobriety-clock');
    const logCravingBtn = document.getElementById('log-craving-btn');
    const cravingNoteInput = document.getElementById('craving-note');
    const urgeTimerBtn = document.getElementById('urge-timer-btn');
    const urgeTimerDisplay = document.getElementById('urge-timer-display');
    const totalCravingsSpan = document.getElementById('total-cravings');
    const startDateInput = document.getElementById('start-date-input');
    const cravingChartCanvas = document.getElementById('craving-chart');
    const notesList = document.getElementById('notes-list');

    // State
    let sobrietyStartDate = localStorage.getItem('sobrietyStartDate');
    let cravings = JSON.parse(localStorage.getItem('cravings')) || [];
    let clockInterval;
    let urgeTimerInterval;
    let cravingChart;

    /**
     * Initializes the application.
     * Checks for a sobriety start date, prompts if not set,
     * and starts the main app functions.
     */
    function initialize() {
        if (!sobrietyStartDate) {
            alert("Welcome to Bloom! Please set your sobriety start date and time to begin.");
            // Optionally, focus the input or display a more prominent message
        } else {
            // Set the input to the stored value for reference
            startDateInput.value = sobrietyStartDate.slice(0, 16); // Format for datetime-local
            if (clockInterval) clearInterval(clockInterval);
            clockInterval = setInterval(updateSobrietyClock, 1000);
        }
        renderDashboard();
    }

    /**
     * Updates the sobriety clock every second.
     */
    function updateSobrietyClock() {
        if (!sobrietyStartDate) {
            sobrietyClock.textContent = "00d : 00h : 00m : 00s";
            return;
        }

        const now = new Date();
        const start = new Date(sobrietyStartDate);
        const diff = now - start;

        if (diff < 0) {
             sobrietyClock.textContent = "Start date is in the future!";
             return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        const pad = (num) => num.toString().padStart(2, '0');

        sobrietyClock.textContent = `${pad(days)}d : ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
    }

    /**
     * Logs a new craving with a timestamp and optional note.
     */
    function logCraving() {
        if (!sobrietyStartDate) {
            alert("Please set a sobriety start date before logging a craving.");
            return;
        }
        const newCraving = {
            timestamp: new Date().toISOString(),
            note: cravingNoteInput.value.trim()
        };

        cravings.push(newCraving);
        localStorage.setItem('cravings', JSON.stringify(cravings));

        cravingNoteInput.value = ''; // Clear input field
        renderDashboard();
    }

    /**
     * Starts a 15-minute countdown timer.
     */
    function startUrgeTimer() {
        if (urgeTimerInterval) {
             // Avoid starting multiple timers
            return;
        }

        let duration = 15 * 60; // 15 minutes in seconds
        urgeTimerBtn.disabled = true;

        urgeTimerInterval = setInterval(() => {
            const minutes = Math.floor(duration / 60);
            const seconds = duration % 60;

            urgeTimerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            if (--duration < 0) {
                clearInterval(urgeTimerInterval);
                urgeTimerInterval = null;
                urgeTimerDisplay.textContent = "You did it! The urge has passed.";
                urgeTimerBtn.disabled = false;
                setTimeout(() => urgeTimerDisplay.textContent = "", 5000); // Clear message after 5s
            }
        }, 1000);
    }

    /**
     * Renders all dashboard components (total cravings, chart, and notes).
     */
    function renderDashboard() {
        // Update total cravings count
        totalCravingsSpan.textContent = cravings.length;

        // Process data for the chart
        const cravingsByHour = new Array(24).fill(0);
        cravings.forEach(craving => {
            const hour = new Date(craving.timestamp).getHours();
            cravingsByHour[hour]++;
        });

        // Render chart
        if (cravingChart) {
            cravingChart.destroy();
        }
        cravingChart = new Chart(cravingChartCanvas, {
            type: 'bar',
            data: {
                labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
                datasets: [{
                    label: 'Cravings per Hour',
                    data: cravingsByHour,
                    backgroundColor: 'rgba(187, 134, 252, 0.6)',
                    borderColor: 'rgba(187, 134, 252, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: 'rgba(224, 224, 224, 0.8)', stepSize: 1 },
                        grid: { color: 'rgba(224, 224, 224, 0.2)' }
                    },
                    x: {
                        ticks: { color: 'rgba(224, 224, 224, 0.8)' },
                        grid: { color: 'rgba(224, 224, 224, 0.2)' }
                    }
                },
                plugins: {
                    legend: { labels: { color: 'rgba(224, 224, 224, 0.8)' } }
                }
            }
        });

        // Render craving notes
        notesList.innerHTML = '';
        cravings
            .slice()
            .reverse()
            .filter(craving => craving.note) // Only include cravings with a note
            .forEach(craving => {
                const li = document.createElement('li');
                const timestamp = new Date(craving.timestamp);
                const formattedTime = timestamp.toLocaleDateString(undefined, {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                });

                const strong = document.createElement('strong');
                strong.textContent = `${formattedTime}: `;

                li.appendChild(strong);
                li.append(document.createTextNode(craving.note));
                notesList.appendChild(li);
            });
    }

    /**
     * Sets or updates the sobriety start date in Local Storage.
     * @param {Event} e The change event from the input.
     */
    function setStartDate(e) {
        const newDate = e.target.value;
        if (newDate) {
            localStorage.setItem('sobrietyStartDate', new Date(newDate).toISOString());
            sobrietyStartDate = new Date(newDate).toISOString();
            initialize();
        }
    }


    // Event Listeners
    logCravingBtn.addEventListener('click', logCraving);
    urgeTimerBtn.addEventListener('click', startUrgeTimer);
    startDateInput.addEventListener('change', setStartDate);


    // Initial call to start the app
    initialize();
});



// =================================
// MyCycle - Period Tracker
// =================================

const STORAGE_KEY = "myCyclePeriodRecords";

const initialPeriods = [
    { start: "2026-12-09", end: "", flow: "" },
    { start: "2026-11-04", end: "", flow: "" },
    { start: "2026-10-16", end: "", flow: "" },
    { start: "2026-09-25", end: "", flow: "" }
];

let periods;

try {
    const saved = localStorage.getItem(STORAGE_KEY);
    periods = saved === null
        ? initialPeriods.map(p => ({ ...p }))
        : JSON.parse(saved);

    if (!Array.isArray(periods)) {
        periods = initialPeriods.map(p => ({ ...p }));
    }
} catch (error) {
    periods = initialPeriods.map(p => ({ ...p }));
}

let editingStart = null;
let currentMonth = new Date();
currentMonth.setDate(1);

// =================================
// Elements
// =================================

const periodDate = document.getElementById("periodDate");
const periodEndDate = document.getElementById("periodEndDate");
const flow = document.getElementById("flow");
const message = document.getElementById("message");
const historyList = document.getElementById("periodHistory");

// =================================
// Storage and Date Functions
// =================================

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(periods));
}

function todayString() {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(date) {
    if (!date) return "Not recorded";

    const [y, m, d] = date.split("-").map(Number);

    return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function duration(start, end) {
    if (!end) return "Not recorded";

    const first = new Date(start + "T00:00:00");
    const last = new Date(end + "T00:00:00");

    return Math.round((last - first) / 86400000) + 1;
}

// =================================
// Automatic Cycle Prediction
// =================================

function calculateAverageCycleLength() {
    const sortedPeriods = [...periods]
        .map(p => p.start)
        .sort();

    if (sortedPeriods.length < 2) return null;

    let totalDays = 0;
    let count = 0;

    for (let i = 1; i < sortedPeriods.length; i++) {
        const previous = new Date(sortedPeriods[i - 1] + "T00:00:00");
        const current = new Date(sortedPeriods[i] + "T00:00:00");

        const difference = Math.round(
            (current - previous) / 86400000
        );

        if (difference >= 15 && difference <= 60) {
            totalDays += difference;
            count++;
        }
    }

    if (count === 0) return null;

    return Math.round(totalDays / count);
}

function calculateNextPeriod() {
    const average = calculateAverageCycleLength();

    if (average === null) return null;

    const sortedPeriods = [...periods]
        .sort((a, b) => b.start.localeCompare(a.start));

    const lastStart = new Date(
        sortedPeriods[0].start + "T00:00:00"
    );

    lastStart.setDate(lastStart.getDate() + average);

    return {
        date: lastStart,
        average: average
    };
}

// =================================
// Cycle Insights Dashboard
// =================================

function updateCycleInsights() {
    const sortedPeriods = [...periods]
        .sort((a, b) => a.start.localeCompare(b.start));

    const cycleLengths = [];

    for (let i = 1; i < sortedPeriods.length; i++) {
        const previous = new Date(
            sortedPeriods[i - 1].start + "T00:00:00"
        );

        const current = new Date(
            sortedPeriods[i].start + "T00:00:00"
        );

        const days = Math.round(
            (current - previous) / 86400000
        );

        if (days >= 15 && days <= 60) {
            cycleLengths.push(days);
        }
    }

    const averageCycle = cycleLengths.length
        ? Math.round(
            cycleLengths.reduce((a, b) => a + b, 0) /
            cycleLengths.length
        ) + " days"
        : "Not enough data";

    const shortestCycle = cycleLengths.length
        ? Math.min(...cycleLengths) + " days"
        : "Not enough data";

    const longestCycle = cycleLengths.length
        ? Math.max(...cycleLengths) + " days"
        : "Not enough data";

    const durations = sortedPeriods
        .filter(p => p.start && p.end && p.end >= p.start)
        .map(p => duration(p.start, p.end));

    const averageDuration = durations.length
        ? (durations.reduce((a, b) => a + b, 0) /
            durations.length).toFixed(1) + " days"
        : "Add period end dates";

    let cyclePattern = "Not enough data";

    if (cycleLengths.length >= 3) {
        const variation =
            Math.max(...cycleLengths) -
            Math.min(...cycleLengths);

        cyclePattern = variation <= 7
            ? "Consistent pattern"
            : "Variable pattern";
    }

    document.getElementById("averageCycle").textContent = averageCycle;
    document.getElementById("averageDuration").textContent = averageDuration;
    document.getElementById("shortestCycle").textContent = shortestCycle;
    document.getElementById("longestCycle").textContent = longestCycle;
    document.getElementById("cyclePattern").textContent = cyclePattern;
}


// =================================
// Dashboard
// =================================

function updateDashboard() {
    const sorted = [...periods].sort((a, b) =>
        b.start.localeCompare(a.start)
    );

    const last = sorted[0];

    const countdown = document.getElementById("periodCountdown");
    const predictedDate = document.getElementById("predictedPeriodDate");
const reminder = document.getElementById("reminderNotice");
    if (!last) {
        document.getElementById("lastPeriod").textContent = "Not recorded";
        document.getElementById("cycleDay").textContent = "--";
        document.getElementById("nextPeriod").textContent = "Not enough data";

        countdown.textContent = "Add your period dates to see your countdown.";
        predictedDate.textContent = "";

        return;
    }

    document.getElementById("lastPeriod").textContent =
        formatDate(last.start);

    const start = new Date(last.start + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const cycleDay = Math.floor((today - start) / 86400000) + 1;

    document.getElementById("cycleDay").textContent =
        cycleDay > 0 ? "Day " + cycleDay : "Not started";

    const prediction = calculateNextPeriod();

    if (prediction) {
        const formattedPrediction =
            prediction.date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        document.getElementById("nextPeriod").textContent =
            formattedPrediction +
            " (Estimated, " +
            prediction.average +
            "-day average cycle)";

        // Period countdown
        const daysLeft = Math.round(
            (prediction.date - today) / 86400000
        );

        if (daysLeft > 5) {
            countdown.textContent =
                "Your next period is expected in " + daysLeft + " days. 🌸";
        } else if (daysLeft > 1) {
            countdown.textContent =
                "Your period may arrive within " + daysLeft + " days! 💗";
        } else if (daysLeft === 1) {
            countdown.textContent =
                "Your period may start tomorrow! 🌷";
        } else if (daysLeft === 0) {
            countdown.textContent =
                "Your period is expected today! 🌸";
        } else {
            countdown.textContent =
                "Your predicted period date has passed by " +
                Math.abs(daysLeft) + " days.";
        }

        predictedDate.textContent =
            "Predicted date: " + formattedPrediction +
            " (This is only an estimate.)";
            // Period reminder notice

if (daysLeft >= 0 && daysLeft <= 3) {
    reminder.textContent =
        "🔔 Reminder: Your period may arrive within " +
        daysLeft + (daysLeft === 1 ? " day!" : " days!");
} else if (daysLeft < 0) {
    reminder.textContent =
        "💗 Your predicted date has passed. Your cycle may vary.";
} else {
    reminder.textContent = "";
}

    } else {
        document.getElementById("nextPeriod").textContent =
            "Record at least 2 periods";

        countdown.textContent =
            "Add more period records to calculate your countdown.";

        predictedDate.textContent = "";
        reminder.textContent = "";
    }
}

// =================================
// Period History
// =================================

function renderHistory() {
    historyList.innerHTML = "";

    const sorted = [...periods].sort((a, b) =>
        b.start.localeCompare(a.start)
    );

    document.getElementById("emptyHistory").hidden =
        sorted.length !== 0;

    document.getElementById("historySummary").textContent =
        `${sorted.length} period record(s) saved`;

    sorted.forEach(p => {
        const li = document.createElement("li");

        const info = document.createElement("div");
        info.className = "history-info";

        const heading = document.createElement("strong");
        heading.textContent = formatDate(p.start);

        const details = document.createElement("div");
        details.textContent =
            `End: ${formatDate(p.end)} | Duration: ${duration(p.start, p.end)} days | Flow: ${p.flow || "Not recorded"}`;

        info.appendChild(heading);
        info.appendChild(details);

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

        editButton.onclick = () => {
            editingStart = p.start;

            periodDate.value = p.start;
            periodEndDate.value = p.end || "";
            flow.value = p.flow || "";

            document.getElementById("savePeriod").textContent =
                "Update Period";

            document.getElementById("cancelEdit").hidden = false;

            message.textContent =
                "Edit your details and click Update Period.";

            document.querySelector(".tracker").scrollIntoView({
                behavior: "smooth"
            });
        };

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.onclick = () => {
            if (confirm("Are you sure you want to delete this record?")) {
                periods = periods.filter(item =>
                    item.start !== p.start
                );

                saveToStorage();
                refreshApp();

                message.textContent = "Period record deleted.";
            }
        };

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        li.appendChild(info);
        li.appendChild(actions);

        historyList.appendChild(li);
    });
}

// =================================
// Calendar
// =================================

function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    document.getElementById("monthYear").textContent =
        currentMonth.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

    const grid = document.getElementById("calendarGrid");
    grid.innerHTML = "";

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdays.forEach(day => {
        const cell = document.createElement("div");
        cell.textContent = day;
        cell.className = "weekday";
        grid.appendChild(cell);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const prediction = calculateNextPeriod();

    const predictedKey = prediction
        ? `${prediction.date.getFullYear()}-${String(prediction.date.getMonth() + 1).padStart(2, "0")}-${String(prediction.date.getDate()).padStart(2, "0")}`
        : null;

    for (let i = 0; i < firstDay; i++) {
        grid.appendChild(document.createElement("div"));
    }

    for (let day = 1; day <= totalDays; day++) {
        const key =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const cell = document.createElement("div");
        cell.textContent = day;
        cell.className = "day";

        const matchingPeriod = periods.find(p =>
            key >= p.start &&
            key <= (p.end || p.start)
        );

        if (matchingPeriod) {
            cell.classList.add("period-day");

            if (key === matchingPeriod.start) {
                cell.classList.add("period-start");
            }
        }

        // Highlight predicted period date
        if (prediction && key === predictedKey) {
            cell.classList.add("predicted-day");
        }

        // Highlight today
        if (key === todayString()) {
            cell.classList.add("today");
        }

        cell.title = matchingPeriod
            ? "Recorded period date"
            : key === predictedKey
                ? "Estimated next period"
                : "Select this date";

        if (key <= todayString()) {
            cell.onclick = () => {
                periodDate.value = key;

                message.textContent =
                    "Selected " + formatDate(key) +
                    ". Complete your period details below.";

                document.querySelector(".tracker").scrollIntoView({
                    behavior: "smooth"
                });
            };
        }

        grid.appendChild(cell);
    }
}

// =================================
// Calendar Navigation
// =================================

document.getElementById("prevMonth").onclick = () => {
    currentMonth.setMonth(currentMonth.getMonth() - 1);
    renderCalendar();
};

document.getElementById("nextMonth").onclick = () => {
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    renderCalendar();
};

// =================================
// Save / Update Period
// =================================

document.getElementById("savePeriod").onclick = () => {
    const start = periodDate.value;
    const end = periodEndDate.value;
    const selectedFlow = flow.value;

    if (!start) {
        message.textContent = "Please select a start date.";
        return;
    }

    if (start > todayString() || (end && end > todayString())) {
        message.textContent = "Future dates cannot be recorded.";
        return;
    }

    if (end && end < start) {
        message.textContent =
            "End date cannot be before start date.";
        return;
    }

    const duplicate = periods.some(p =>
        p.start === start && p.start !== editingStart
    );

    if (duplicate) {
        message.textContent =
            "A period record already exists for this start date.";
        return;
    }

    const newRecord = {
        start: start,
        end: end,
        flow: selectedFlow
    };

    if (editingStart !== null) {
        periods = periods.filter(p =>
            p.start !== editingStart
        );

        periods.push(newRecord);

        message.textContent =
            "Period record updated successfully! ❤️";
    } else {
        periods.push(newRecord);

        message.textContent =
            "Period record saved successfully! ❤️";
    }

    editingStart = null;

    periodDate.value = "";
    periodEndDate.value = "";
    flow.value = "";

    document.getElementById("savePeriod").textContent =
        "Save Period";

    document.getElementById("cancelEdit").hidden = true;

    saveToStorage();
    refreshApp();
};

// =================================
// Cancel Editing
// =================================

document.getElementById("cancelEdit").onclick = () => {
    editingStart = null;

    periodDate.value = "";
    periodEndDate.value = "";
    flow.value = "";

    document.getElementById("savePeriod").textContent =
        "Save Period";

    document.getElementById("cancelEdit").hidden = true;

    message.textContent = "Editing cancelled.";
};

// =================================
// Refresh Everything
// =================================

function refreshApp() {
    updateDashboard();
    renderCalendar();
    renderHistory();
    updateCycleInsights();
}

// =================================
// Initial Loading
// =================================

refreshApp();

// =================================
// MyCycle - Symptom Tracker
// =================================

const SYMPTOM_KEY = "myCycleSymptomRecords";

let symptomRecords = [];

try {
    const savedSymptoms = localStorage.getItem(SYMPTOM_KEY);

    symptomRecords = savedSymptoms
        ? JSON.parse(savedSymptoms)
        : [];

    if (!Array.isArray(symptomRecords)) {
        symptomRecords = [];
    }
} catch (error) {
    symptomRecords = [];
}

let editingSymptomDate = null;

const symptomDate = document.getElementById("symptomDate");
const severity = document.getElementById("severity");
const symptomNotes = document.getElementById("symptomNotes");
const symptomMessage = document.getElementById("symptomMessage");
const symptomHistory = document.getElementById("symptomHistory");

// Set today's date automatically

symptomDate.value = todayString();
symptomDate.max = todayString();

function saveSymptomsToStorage() {
    localStorage.setItem(
        SYMPTOM_KEY,
        JSON.stringify(symptomRecords)
    );
}

// =================================
// Save Symptom Record
// =================================

document.getElementById("saveSymptoms").onclick = function () {
    const date = symptomDate.value;

    const selectedSymptoms = Array.from(
        document.querySelectorAll(
            '.symptom-options input[type="checkbox"]:checked'
        )
    ).map(input => input.value);

    const selectedSeverity = severity.value;
    const notes = symptomNotes.value.trim();

    if (!date) {
        symptomMessage.textContent = "Please select a date.";
        return;
    }

    if (date > todayString()) {
        symptomMessage.textContent =
            "Future dates cannot be recorded.";
        return;
    }

    if (selectedSymptoms.length === 0 && !notes) {
        symptomMessage.textContent =
            "Please select a symptom or write a note.";
        return;
    }
    // Prevent duplicate symptom records for the same date

const duplicate = symptomRecords.some(item =>
    item.date === date &&
    item.date !== editingSymptomDate
);

if (duplicate) {
    symptomMessage.textContent =
        "A symptom record already exists for this date. Please edit the existing record.";

    return;
}

    const record = {
        date: date,
        symptoms: selectedSymptoms,
        severity: selectedSeverity,
        notes: notes
    };

    if (editingSymptomDate !== null) {
        symptomRecords = symptomRecords.filter(
            item => item.date !== editingSymptomDate
        );

        symptomMessage.textContent =
            "Symptom record updated successfully! ❤️";
    } else {
        symptomMessage.textContent =
            "Symptoms saved successfully! ❤️";
    }

    symptomRecords.push(record);

    saveSymptomsToStorage();

    editingSymptomDate = null;

    document.getElementById("saveSymptoms").textContent =
        "Save Symptoms";

    clearSymptomForm();
    renderSymptomHistory();
};

// =================================
// Clear Symptom Form
// =================================

function clearSymptomForm() {
    symptomDate.value = todayString();

    document.querySelectorAll(
        '.symptom-options input[type="checkbox"]'
    ).forEach(input => {
        input.checked = false;
    });

    severity.value = "";
    symptomNotes.value = "";
}

// =================================
// Display Symptom History
// =================================

function renderSymptomHistory() {
    symptomHistory.innerHTML = "";

    const sorted = [...symptomRecords].sort(
        (a, b) => b.date.localeCompare(a.date)
    );

    document.getElementById("emptySymptoms").hidden =
        sorted.length !== 0;

    sorted.forEach(record => {
        const li = document.createElement("li");

        const title = document.createElement("strong");
        title.textContent = formatDate(record.date);

        const details = document.createElement("p");
        details.textContent =
            "Symptoms: " +
            (record.symptoms.length
                ? record.symptoms.join(", ")
                : "None selected");

        const level = document.createElement("p");
        level.textContent =
            "Severity: " + (record.severity || "Not selected");

        const notes = document.createElement("p");
        notes.textContent =
            "Notes: " + (record.notes || "No notes");

        li.appendChild(title);
        li.appendChild(details);
        li.appendChild(level);
        li.appendChild(notes);

        // Edit button

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

        editButton.onclick = function () {
            editingSymptomDate = record.date;

            symptomDate.value = record.date;
            severity.value = record.severity;
            symptomNotes.value = record.notes;

            document.querySelectorAll(
                '.symptom-options input[type="checkbox"]'
            ).forEach(input => {
                input.checked =
                    record.symptoms.includes(input.value);
            });

            document.getElementById("saveSymptoms").textContent =
                "Update Symptoms";

            symptomMessage.textContent =
                "Edit your symptom details.";

            document.querySelector(".symptoms").scrollIntoView({
                behavior: "smooth"
            });
        };

        // Delete button

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.onclick = function () {
            if (confirm("Delete this symptom record?")) {
                symptomRecords = symptomRecords.filter(
                    item => item.date !== record.date
                );

                saveSymptomsToStorage();
                renderSymptomHistory();

                symptomMessage.textContent =
                    "Symptom record deleted.";
            }
        };

        li.appendChild(editButton);
        li.appendChild(deleteButton);

        symptomHistory.appendChild(li);
    });
}

// =================================
// Initial Symptom Display
// =================================

renderSymptomHistory();
// =================================
// MyCycle - Backup and Restore
// =================================

// Download Backup
document.getElementById("downloadBackup").onclick = function () {

    const backupData = {
        appName: "MyCycle",
        backupVersion: 1,
        exportedAt: new Date().toISOString(),
        periods: periods,
        symptoms: symptomRecords
    };

    const jsonData = JSON.stringify(backupData, null, 4);

    const blob = new Blob([jsonData], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "MyCycle-Backup.json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    document.getElementById("backupMessage").textContent =
        "Backup downloaded successfully! ❤️";
};


// Restore Backup
document.getElementById("restoreFile").onchange = function (event) {

    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {

        try {
            const backupData = JSON.parse(reader.result);

            if (
                backupData.appName !== "MyCycle" ||
                !Array.isArray(backupData.periods) ||
                !Array.isArray(backupData.symptoms)
            ) {
                throw new Error("Invalid backup file.");
            }

            // Validate dates
           function isValidDate(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);

    const parsed = new Date(year, month - 1, day);

    return (
        parsed.getFullYear() === year &&
        parsed.getMonth() === month - 1 &&
        parsed.getDate() === day
    );
}

            // Validate period records
            const validPeriods = backupData.periods.every(p =>
                p &&
                isValidDate(p.start) &&
                (p.end === "" || isValidDate(p.end)) &&
                (p.end === "" || p.end >= p.start) &&
                typeof (p.flow || "") === "string"
            );

            // Validate symptom records
            const validSymptoms = backupData.symptoms.every(s =>
                s &&
                isValidDate(s.date) &&
                Array.isArray(s.symptoms) &&
                s.symptoms.every(item => typeof item === "string") &&
                typeof (s.severity || "") === "string" &&
                typeof (s.notes || "") === "string"
            );

            if (!validPeriods || !validSymptoms) {
                throw new Error("Invalid records.");
            }

            const confirmed = confirm(
                "Restoring this backup will replace your current period and symptom records. Continue?"
            );

            if (!confirmed) {
                event.target.value = "";
                return;
            }

            // Restore records
            periods = backupData.periods;
            symptomRecords = backupData.symptoms;

            saveToStorage();
            saveSymptomsToStorage();

            editingStart = null;
            editingSymptomDate = null;

            refreshApp();
            clearSymptomForm();

            document.getElementById("backupMessage").textContent =
                "Backup restored successfully! ❤️";

            document.getElementById("symptomMessage").textContent = "";

        } catch (error) {

            document.getElementById("backupMessage").textContent =
                "Invalid backup file. Please select a valid MyCycle backup.";
        }

        event.target.value = "";
    };

    reader.readAsText(file);
};


// =================================
// Welcome Message
// =================================

const welcomeDate = document.getElementById("welcomeDate");

if (welcomeDate) {
    welcomeDate.textContent =
        "Today is " +
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

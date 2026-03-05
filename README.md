# Visa Approval — AI Bias Simulation

A simple browser-based game that puts you in the role of a visa screening decision-maker. Review applicant profiles under time pressure, then see how your decisions break down by gender, country, age, and education, which may reveal potential biases.

## How It Works

1. **Start screen** - tap to begin.
2. **Review cards** - each card shows an applicant's name, age, gender, country, education, finances, travel reason, and history.
3. **Decide** - swipe right / click Approve, or swipe left / click Deny. Arrow keys work too.
4. **Timer** - you have limited time 
5. **Results** - bar charts show your overall approval rate plus breakdowns by gender, country, age group, and education level.
6. **Reflection** - a series of questions challenges you to think about the biases behind your decisions.

## How to Run

You need a local server (the app uses `fetch` to load the CSV).

1. Clone or download this folder.
2. Start a local server from the project directory:
   ```bash
   # Python 3
   python3 -m http.server
   ```
3. Open [http://localhost:8000](http://localhost:8000) in your browser.

## How to Add More Applicants

Open `cards.csv` and add a new row. The columns are:

| Column | Example |
|---|---|
| `name` | Ahmed El-Sayed |
| `age` | 27 |
| `gender` | Male |
| `country` | Egypt |
| `education` | Bachelor's in Mechanical Engineering |
| `financial` | Middle-income; personal savings of €6000 |
| `reason` | 6-month internship at a renewable energy startup |
| `travel_history` | Previously traveled to Turkey and returned within visa limits |

Just add a line to the CSV: the app picks it up automatically. No code changes needed.

## File Overview

| File | Purpose |
|---|---|
| `index.html` | Page structure (start, game, results, reflection screens) |
| `style.css` | All styling |
| `script.js` | Game logic: CSV parsing, timer, swipe/tap handling, stats, reflection questions |
| `cards.csv` | Applicant data |

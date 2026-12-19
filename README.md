# NEXUS CALCULATOR

**Smart calculations. Beautiful simplicity.**

A modern, glassmorphic calculator web app built with pure **HTML, CSS, and JavaScript** — no frameworks and no `eval()`.

Live demo (after enabling GitHub Pages): `https://messi37-crypto.github.io/simple-calculator/`

## Features

- **Core Arithmetic:** Addition, subtraction, multiplication, division, and decimal support
- **Safe Math Engine:** Built with clean JavaScript logic (no `eval()`) and floating-point precision cleanup (`0.1 + 0.2 = 0.3`)
- **Chained Calculations & Repeated `=`:** Smoothly evaluates multi-step expressions
- **Friendly Error Handling:** Clear messages and subtle shake feedback for division by zero and invalid inputs
- **Keyboard Support:** Full keyboard input (`0–9`, `.`, `+`, `-`, `*`, `/`, `Enter`/`=`, `Backspace`, `Esc`/`Delete`/`C`) with visual key press highlights
- **Calculation History:** Automatically saves previous calculations in `localStorage` — click any entry to reuse its result, or clear history anytime
- **Copy Result Button:** One-click clipboard copy with confirmation toast feedback
- **Light / Dark Mode Toggle:** Smooth animated theme switcher persisted in `localStorage`
- **Glassmorphism UI:** Deep midnight theme with electric purple, blue, and cyan gradients, animated ambient orbs, and responsive design for desktop, tablet, and mobile

## Project Structure

```text
simple-calculator/
├── index.html               # Semantic page structure
├── style.css                # Glassmorphism UI, themes & animations
├── script.js                # Safe calculator logic, history & keyboard support
└── original-calculator.html # My original first version (for comparison)
```

## How to Run Locally

1. Clone or download this repository.
2. Open `index.html` directly in your browser — or right-click it in VS Code and select **Open with Live Server**.

## Built With

- HTML5
- CSS3 (Custom Properties, Grid, Flexbox, Glassmorphism)
- Vanilla JavaScript (ES6+, `localStorage`, Clipboard API)

---

*Built with curiosity by a First-Year CSE Data Science Student.*

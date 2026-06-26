# BigQuery Release Notes Explorer

A premium, modern web application built with Python Flask and vanilla HTML/JS/CSS that fetches, parses, and formats the official Google Cloud BigQuery Release Notes feed. It enables real-time search, categorization, and sharing of specific release updates directly to X (formerly Twitter).

---

## ✨ Features

- **Live Feed Synchronization**: Fetch and parse the official Google Cloud Atom feed on-demand.
- **Smart DOM Parsing**: Automatically breaks down aggregated release entries (grouped by date) into individual change items (Features, Changes, Deprecations, Fixes).
- **Search & Categorization**: Search by keywords or filter by release types using visual pills.
- **X/Twitter Sharing Integration**: A custom, interactive composer modal that calculates characters (handling Twitter's 23-character link constraint) to tweet about a specific update.
- **Glassmorphic Theme**: A modern dashboard designed with CSS glow orbs, backdrop filters, responsive layouts, and smooth micro-animations.

---

## 📂 Project Structure

```text
├── app.py                   # Flask server & XML parsing engine
├── templates/
│   └── index.html           # Main semantic HTML template & layout
├── static/
│   ├── css/
│   │   └── style.css        # Premium vanilla CSS variables, animations, and typography
│   └── js/
│       └── app.js           # Client-side DOM parsing, filtering, and Twitter intent controller
└── README.md                # Project documentation and guide
```

---

## 🚀 Getting Started

### 📋 Prerequisites

Ensure you have **Python 3.8+** installed. You will also need `Flask` and `requests`.

### 🔧 Installation

1. Clone or download this project workspace.
2. Install the required Python packages:
   ```bash
   pip install flask requests
   ```

### 💻 Running the Application

1. Start the Flask server:
   ```bash
   python app.py
   ```
2. Open your web browser and navigate to:
   [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## ⚙️ How It Works

1. **Backend**:
   - The user opens the web application or clicks the **Refresh** button.
   - The Flask server sends a request to Google Cloud to fetch the XML feed at `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
   - The server parses the Atom XML namespaces and returns the structured data (including dates and raw HTML content) as a JSON response.
2. **Frontend**:
   - The client-side controller (`app.js`) consumes the JSON.
   - It instantiates a virtual DOM parser to parse the raw entry content, grouping description blocks under their corresponding update header types (e.g., `<h3>Feature</h3>`, `<h3>Change</h3>`).
   - The UI renders the parsed nodes dynamically into a timeline view with custom type-based styles.
   - User searches or filter selections update the UI immediately without page reloads.
3. **Sharing**:
   - Clicking **Tweet This** calculates the character count, trims the update text to fit, prepopulates the text template, and opens X's intent gateway.

# Empatho - Your Compassionate Mental Health Companion

Empatho is a web-based application designed to be a compassionate companion for mental health and wellness. It provides users with tools for mood tracking, a supportive chat feature, and a comprehensive dashboard to visualize their mental health journey.

## Features

* **Mood Tracking:** Log your daily moods with a score, a label, and optional notes.
* **AI Chat Companion:** Engage in supportive conversations with an AI-powered chat assistant.
* **Wellness Dashboard:** Get a holistic view of your mental health with a wellness score, mood trends, and activity tracking.
* **Goal Setting:** Set and track personal wellness goals to stay motivated.
* **Resource Library:** Access a curated list of articles, exercises, and hotlines for mental health support.
* **Data Export:** Export your mood and conversation data for personal records or to share with a professional.

## Tech Stack

### Backend

* **Framework:** FastAPI
* **Database:** SQLAlchemy with SQLite (default)
* **AI/ML:**
    * `ollama` for Large Language Model (LLM) integration
    * `textblob` for sentiment analysis
* **Dependencies:** See `backend/app/requirements.txt`

### Frontend

* **Framework:** React with Vite
* **Styling:** Tailwind CSS
* **Charting:** Recharts
* **Icons:** Lucide React
* **Dependencies:** See `frontend/package.json`

## Getting Started

### Prerequisites

* Python 3.7+
* Node.js and npm
* Ollama installed and running with a model (e.g., `llama3`)

### Backend Setup

1.  **Navigate to the backend directory:**
    ```bash
    cd backend/app
    ```

2.  **Create and activate a virtual environment:**
    ```bash
    python -m venv .venv
    source .venv/bin/activate  # On Windows, use `.venv\Scripts\activate`
    ```

3.  **Install dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Create a `.env` file** from the example and configure it:
    ```bash
    cp .env.example .env
    ```

5.  **Run the backend server:**
    ```bash
    uvicorn main:app --reload
    ```
    The backend will be available at `http://localhost:8000`.

### Frontend Setup

1.  **Navigate to the frontend directory:**
    ```bash
    cd frontend
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the frontend development server:**
    ```bash
    npm run dev
    ```
    The frontend will be available at `http://localhost:5173`.

## API Endpoints

The main API endpoints are defined in `backend/app/main.py` and include:

* `POST /api/users`: Create a new user.
* `POST /api/mood`: Log a mood entry.
* `GET /api/mood/history`: Get mood history for a user.
* `GET /api/mood/stats`: Get mood statistics.
* `POST /api/chat`: Interact with the chat companion.
* `GET /api/resources`: Get wellness resources.
* `GET /api/goals`: Get user goals.
* `POST /api/goals`: Create a new goal.
* `PATCH /api/goals/{goal_id}/progress`: Update goal progress.
* `GET /api/dashboard/overview`: Get an overview of wellness data.
* `GET /api/export`: Export user data.

## Contributing

Contributions are welcome! Please feel free to open an issue or submit a pull request.

## License

This project is open-source and available to everyone.

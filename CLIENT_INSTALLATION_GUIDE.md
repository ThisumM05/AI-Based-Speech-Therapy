# Client Installation & Setup Guide

Welcome to the **AI-Based Speech Therapy Application**. This guide provides step-by-step instructions on what you need to download and install on your device to successfully run this project.

## 1. Required Software Installations

Before running the project, please download and install the following software on your device:

### Code Editor & AI Assistant (Required)
*   **Visual Studio Code (VS Code):** Used to open, view, and run the project code.
    *   Download: [https://code.visualstudio.com/download](https://code.visualstudio.com/download)
*   **Antigravity:** AI coding assistant to help manage and run the project.
    *   Download: [https://antigravity.google/download](https://antigravity.google/download)

### Core Technologies
*   **Node.js (LTS version):** Required to run both the frontend and backend servers.
    *   Download: [https://nodejs.org/](https://nodejs.org/) (Choose the LTS - Long Term Support version)
*   **Python (3.9 or higher):** Required for the AI-based speech and audio analysis features.
    *   Download: [https://www.python.org/downloads/](https://www.python.org/downloads/)
    *   *Important for Windows during installation: Check the box that says "Add Python to PATH".*
*   **FFmpeg:** Required for audio and video processing.
    *   Download: [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html)
    *   *Note: Ensure FFmpeg is added to your system's Environment Variables (PATH).*

### Database
*   **MariaDB or MySQL:** The system requires a relational database to store user and session data.
    *   **MariaDB (Recommended/Default):** [https://mariadb.org/download/](https://mariadb.org/download/)
    *   **MySQL (Fully Adaptable):** [https://dev.mysql.com/downloads/installer/](https://dev.mysql.com/downloads/installer/)
    *   *Note: The project uses Sequelize ORM, so while MariaDB is the default configuration, MySQL will work perfectly without major code changes.*

---

## 2. Technology Stack Overview

For your reference, here is the complete technology stack used in this project:

### Frontend
*   **React 18:** Core UI library.
*   **React Bootstrap:** UI component library for responsive design.
*   **React Router DOM:** For navigating between different pages.
*   **React Hook Form & Yup:** For form handling and validation.
*   **Axios:** For making API requests to the backend.

### Backend
*   **Node.js & Express.js:** Core server framework.
*   **Sequelize:** Object-Relational Mapper (ORM) for secure database interactions.
*   **JSON Web Tokens (JWT) & bcrypt:** For secure authentication and password hashing.
*   **Multer:** For handling audio and video file uploads.
*   **Fluent-FFmpeg:** For media file conversion and processing.

### AI & Machine Learning
*   **Python Scripts:** Core scripts for processing the speech data.
*   **TensorFlow.js (@tensorflow/tfjs):** Used for potential in-browser machine learning tasks.
*   **Python Dependencies:** Handled via `requirements.txt` (includes necessary data science and audio processing libraries).

### Database Layer
*   **MariaDB:** (Adaptable to MySQL). Stores patient data, therapy session logs, and doctor/admin RBAC (Role-Based Access Control) details.

---

## 3. How to Set Up the Project in VS Code

Once you have installed the software mentioned in Section 1:

1.  Open **Visual Studio Code**.
2.  Go to `File > Open Folder...` and select the `AI-Based Speech Therapy` extracted folder.
3.  Open the VS Code terminal by going to `Terminal > New Terminal` (or pressing `` Ctrl + ` ``).
4.  You will need two separate terminal windows (one for the backend, one for the frontend).

### Step 3a: Database Setup
1.  Open your MariaDB or MySQL command line or a tool like phpMyAdmin/MySQL Workbench.
2.  Create a database using your preferred credentials.
3.  In the `backend` folder of the project, copy `.env.example` and rename it to `.env`.
4.  Update the database credentials in the `.env` file to match your local database (e.g., `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

### Step 3b: Backend & AI Setup
In the VS Code terminal, navigate to the backend folder and install dependencies:
```bash
cd backend
npm install
npm run ai:setup:windows
```
*Note: Make sure your database is running. You can then seed the database (optional) with `npm run db:seed`, and finally start the server with `npm start`.*

### Step 3c: Frontend Setup
Open a second VS Code terminal, navigate to the frontend folder and install dependencies:
```bash
cd frontend
npm install
npm start
```
This will start the frontend interface, which should automatically open in your web browser.

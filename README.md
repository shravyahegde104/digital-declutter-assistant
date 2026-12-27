# 🧹 Digital Declutter Assistant

**A smart file management application to analyse, organise and declutter your digital storage.**

Digital Declutter Assistant is a full-stack web application that helps users analyse their files, identify duplicates, locate large and older files, and understand their storage usage through an interactive dashboard.

## ✨ Key Features

- **Dashboard:** View scanned files, storage usage and file statistics.
- **Folder Scanning:** Scan user-selected folders and analyse their contents.
- **Duplicate Detection:** Identify duplicate files and potential storage savings.
- **Large Files:** Find files consuming significant storage space.
- **Old Files:** Identify older files for review.
- **Storage Analytics:** View storage usage by category and file extension.
- **Recommendations:** Review file-management suggestions.
- **Scan History:** Access previous scan records.
- **Safe Cleanup:** Move selected files to the Windows Recycle Bin.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React + TypeScript | Frontend development |
| CSS | User interface design |
| Vite | Frontend development server |
| Java 25 | Backend programming |
| Spring Boot 4.1.1 | REST API development |
| Spring Data JPA | Database operations |
| MySQL 8 | Data storage |
| Maven | Dependency management |

## 🏗️ Architecture

The application follows a three-layer architecture:

1. **Frontend:** React and TypeScript provide the interactive user interface.
2. **Backend:** Spring Boot handles folder scanning, file analysis and API requests.
3. **Database:** MySQL stores scan records and scanned file information.

**Workflow:**

User → React Frontend → Spring Boot REST API → MySQL Database

## 📁 Project Structure

```text
digital-declutter-assistant/
│
├── backend/
│   ├── src/main/java/app/declutter/
│   ├── src/main/resources/
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── database/
│   └── schema.sql
│
├── .gitignore
├── README.md
└── LICENSE
```

## ⚙️ Installation and Setup

**Prerequisites:** JDK 25, Maven, Node.js 24 and MySQL 8.

**1. Clone the repository**

```bash
git clone https://github.com/shravyahegde104-collab/digital-declutter-assistant.git
cd digital-declutter-assistant
```

**2. Create the database**

```sql
CREATE DATABASE IF NOT EXISTS digital_declutter;
```

**3. Start the backend**

```powershell
cd backend
$env:DB_PASSWORD = Read-Host "Enter MySQL password"
mvn spring-boot:run
```

**4. Start the frontend** (in a second terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open: http://localhost:5173

## 🔐 Security

- Database credentials are supplied through environment variables.
- Sensitive environment files are excluded using `.gitignore`.
- The backend listens on localhost by default.
- Cleanup operations include safety checks and use the Recycle Bin.

**Note:** The application is designed for local use and demonstration. Authentication and automated tests are not currently implemented.

## 🚀 Future Enhancements

- User authentication and account management.
- Advanced file categorisation.
- Automated scheduled scanning.
- Detailed storage reports.
- File preview and organisation.
- Improved analytics and dashboard visualisations.

## 👩‍💻 Author

**Shravya Hegde**

Computer Science and Engineering – Data Science

GitHub: [shravyahegde104-collab](https://github.com/shravyahegde104-collab)

---

**Digital Declutter Assistant – Making digital storage smarter and more organised.**
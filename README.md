# Digital Declutter Assistant
Take control of your digital space. React + TypeScript, Spring Boot 4.1.1, MySQL 8.

**Status: this code has not been compiled or tested yet.**

## Setup (PowerShell; needs JDK 25, Maven, Node 24, MySQL 8)
    Expand-Archive .\digital-declutter-assistant.zip -DestinationPath .
    cd digital-declutter-assistant
    code .
    mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS digital_declutter"

Backend (terminal 1):

    cd backend
    $env:DB_PASSWORD = Read-Host "MySQL password"
    mvn spring-boot:run

Frontend (terminal 2), then open http://localhost:5173 :

    cd frontend
    npm install
    npm run dev

Tables are created automatically. DB_USER and DB_URL can also be set.

## Test safely
Make a new folder holding two copies of one file, scan it, check Duplicates, move one copy to the Recycle Bin and confirm it can be restored. Run `npm run build` to type-check.

## GitHub (create an empty repository first)
    git init
    git add .
    git commit -m "Initial commit"
    git branch -M main
    git remote add origin https://github.com/YOUR_USER/digital-declutter-assistant.git
    git push -u origin main

## API
- GET /api/scans: history
- POST /api/scans {"folder":"..."}: start a scan
- GET /api/scans/{id}/files: files in a scan
- POST /api/scans/{id}/trash {"ids":[1]}: move up to 20 files to the Recycle Bin

## Architecture and security
Controller (Api), service (ScanService), repositories, entities (Scan, FileEntry). The backend listens on localhost only and has no login, so do not expose it. System folders, drive roots and the app folder are blocked. Files are re-checked before they go to the Recycle Bin.

## Troubleshooting
Access denied: wrong DB_PASSWORD. Unknown database: run the CREATE DATABASE command. Port in use: free 8080 or 5173. Network and some removable drives may have no Recycle Bin, so check before cleaning files there.

## Not yet included
Maven Wrapper, automated tests, DTO layer for responses, cleanup history table, icons and animations, screenshots, extra docs files.

# EcoBin Smart: Smart Dustbin Reservation System

A smart dustbin with an automatic lid, live fill-level monitoring and an online reservation system. Built with NodeMCU ESP8266, Firebase Realtime Database and GitHub Pages.

**Live Website:** https://kalash-2006.github.io/smart-dustbin/

---

## Features

- **Live dustbin status:** EMPTY, HALF FULL or FULL
- **Lid status:** OPEN or CLOSED
- **Availability:** shows whether the dustbin is Available or Reserved
- **Reservation form:** name, usage time (10 / 20 / 30 minutes) and WhatsApp number
- **Personal session view:** the user who reserved sees a thank-you message, their details, a countdown timer and the live dustbin status
- **Finish Use button:** end the session early
- **Automatic expiry:** the reservation ends when the timer finishes
- **WhatsApp messages:** booking details are sent to the admin and the user through WhatsApp links
- **Admin panel:** available at `index.html?admin=1`

---

## How It Works

```
NodeMCU ESP8266  --->  Firebase Realtime Database  <---  Website (GitHub Pages)
 (sensors + servo)       (bin status, lid, reservation)      (live status + reservation)
```

1. An ultrasonic sensor detects a person and the servo motor opens the lid.
2. A second ultrasonic sensor measures how full the bin is.
3. The NodeMCU sends the bin status and lid status to Firebase over WiFi.
4. The website reads Firebase every 2 seconds and shows the live data.
5. When a user reserves the dustbin, the reservation is saved in Firebase and the timer starts.

---

## Hardware Used

| Component | Purpose |
|---|---|
| NodeMCU ESP8266 | Main controller with WiFi |
| HC-SR04 Ultrasonic Sensor (x2) | One detects a person, one measures the bin level |
| Servo Motor | Opens and closes the lid |
| Dustbin | The bin itself |
| Jumper wires and USB cable | Connections and power |

### Pin Connections

| Part | NodeMCU Pin |
|---|---|
| Person sensor TRIG | D5 |
| Person sensor ECHO | D6 |
| Bin level sensor TRIG | D1 |
| Bin level sensor ECHO | D2 |
| Servo signal | D4 |

### Bin Level Logic

| Distance | Status |
|---|---|
| 9 cm or more | EMPTY |
| 4 cm to 9 cm | HALF FULL |
| 1 cm to 4 cm | FULL |

---

## Software and Services

- HTML, CSS and JavaScript (frontend)
- Arduino IDE (NodeMCU programming)
- Firebase Realtime Database (data storage)
- GitHub Pages (website hosting)
- WhatsApp click-to-chat links (notifications)

---

## Project Structure

```
smart-dustbin/
├── index.html      # Main page
├── css/
│   └── style.css   # Design and layout
├── js/
│   └── app.js      # Firebase connection, reservation logic, timer, admin panel
└── README.md       # Project description
```

---

## Setup Guide

### 1. Firebase

1. Create a project in the Firebase console.
2. Create a **Realtime Database**.
3. Add the database URL in `js/app.js` (`DB_URL`) and in the Arduino code.

### 2. NodeMCU

1. Install the ESP8266 board package in Arduino IDE.
2. Select **NodeMCU 1.0 (ESP-12E Module)**.
3. Enter your WiFi name and password in the Arduino code (2.4 GHz WiFi only).
4. Upload the code and open the Serial Monitor at 9600 baud.
5. Confirm that `WiFi CONNECTED` and `Code: 200` messages appear.

### 3. Website

1. Open `js/app.js` and set `ADMIN_NUMBER` to your WhatsApp number (with 91, without +).
2. Push the project to GitHub.
3. Go to **Settings > Pages**, choose branch `main` and folder `/ (root)`, then save.

---

## Database Structure

```
bin
 ├── status       : "EMPTY" | "HALF FULL" | "FULL"
 └── lid          : "OPEN" | "CLOSED"
reservation
 ├── name
 ├── whatsapp
 ├── minutes
 ├── startTime
 ├── endTime
 └── active       : true | false
```

---

## Notes

- This is a demo project. The database rules are open for testing. Secure them before real-world use.
- Do not upload WiFi passwords or private keys to a public repository.
- The NodeMCU supports 2.4 GHz WiFi only.

---

## Author

**Kalash**
GitHub: [Kalash-2006](https://github.com/Kalash-2006)

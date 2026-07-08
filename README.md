# 🏦 Bank Management System

**A web-based banking system that lets customers deposit, withdraw, and track transactions**, with data persisted in a MySQL database.

---

## 📖 About the Project

This project simulates core banking operations through a simple web interface — allowing customers to perform deposits and withdrawals while maintaining an accurate, persistent transaction record in a MySQL database.

---

## ✨ Key Features

- 💰 **Deposit Management** — customers can add funds to their account balance
- 💸 **Withdrawal Management** — customers can withdraw funds, with balance validation
- 📜 **Transaction Tracking** — every deposit/withdrawal is logged and retrievable
- 🗄️ **Persistent Storage** — MySQL database stores customer and transaction records
- 🎨 **Simple, Functional UI** — built with HTML/CSS for clear navigation between banking actions

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Structure | HTML |
| Styling | CSS |
| Interactivity | JavaScript |
| Database | MySQL |

---

## 🗂️ Core Modules

1. **Customer Accounts** — stores customer details and current balance
2. **Deposit Module** — updates balance and logs a deposit transaction
3. **Withdrawal Module** — validates sufficient balance, updates balance, and logs a withdrawal transaction
4. **Transaction History** — records and displays past deposits/withdrawals per customer

---

## 🚀 Getting Started

1. Clone the repository
   ```bash
   git clone https://github.com/janani-pb/bank-management-system.git
   ```
2. Set up MySQL and create the database (import `.sql` file from `/database` if included)
3. Update database connection credentials in the project config
4. Open `index.html` in your browser or serve via a local server (e.g. XAMPP)

---

## 🔮 Future Improvements

- Add user authentication/login for account security
- Support fund transfers between accounts
- Add admin dashboard for managing customers
- Generate downloadable transaction statements (PDF)
- Migrate backend logic to Node.js/Express or PHP for stronger validation

---

## 👩‍💻 Author

**Janani Balasubramaniam**
📧 jananibalasubramaniam25@gmail.com
🔗 [LinkedIn](https://www.linkedin.com/in/janani-balasubramaniam-a3409a327)

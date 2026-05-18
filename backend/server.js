const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const db = require("./db");

const app = express();
app.use(cors());
app.use(bodyParser.json());


// 🔐 LOGIN
app.post("/login", (req, res) => {
    const { username, password } = req.body;

    console.log(username, password);

    db.query(
        "SELECT * FROM Users WHERE username=? AND password=?",
        [username, password],
        (err, result) => {
            if (err) return res.send(err);

            if (result.length === 0) {
                return res.status(401).send("Invalid login");
            }

            res.json(result[0]);
        }
    );
});

// 👑 ADMIN - All Customers
app.get("/admin/customers", (req, res) => {
    db.query("SELECT * FROM Customer", (err, result) => {
        if (err) return res.send(err);
        res.json(result);
    });
});


// 👑 ADMIN - All Accounts
app.get("/admin/accounts", (req, res) => {
    db.query(`
        SELECT a.*, c.name 
        FROM Account a
        JOIN Customer c ON a.customer_id = c.customer_id
    `, (err, result) => {
        if (err) return res.send(err);
        res.json(result);
    });
});


// 👤 CUSTOMER - Accounts
app.get("/customer/accounts/:id", (req, res) => {
    db.query(
        "SELECT * FROM Account WHERE customer_id=?",
        [req.params.id],
        (err, result) => {
            if (err) return res.send(err);
            res.json(result);
        }
    );
});


// 👤 CUSTOMER - Transactions
app.get("/customer/transactions/:id", (req, res) => {
    const sql = `
    SELECT t.* FROM Transaction_Table t
    JOIN Account a ON t.account_number = a.account_number
    WHERE a.customer_id = ?
    ORDER BY t.transaction_date DESC
    `;

    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.send(err);
        res.json(result);
    });
});

// ✅ ADD CUSTOMER (FROM FRONTEND)
app.post("/addCustomer", (req, res) => {
    console.log("DATA:", req.body);
    const { name, address, phone, email } = req.body;
    

    if (!name || !phone) {
        return res.send("Name and phone required");
    }

    db.beginTransaction(err => {
        if (err) return res.send(err);

        // 1️⃣ INSERT CUSTOMER
        const customerSql = `
            INSERT INTO Customer (name, address, phone, email)
            VALUES (?, ?, ?, ?)
        `;

        db.query(customerSql, [name, address, phone, email], (err1, result1) => {
            if (err1) {
                return db.rollback(() => res.send(err1));
            }

            const customerId = result1.insertId;

            // 2️⃣ GENERATE ACCOUNT NUMBER + CREATE ACCOUNT
            const accountSql = `
                INSERT INTO Account (account_type, balance, customer_id, branch_id)
                VALUES ('Savings', 0, ?, 1)
            `;

            db.query(accountSql, [customerId], (err2, result2) => {
                if (err2) {
                    return db.rollback(() => res.send(err2));
                }

                const accountNumber = result2.insertId;

                // 3️⃣ GENERATE USERNAME + PASSWORD
                const username = name.toLowerCase().replace(/\s/g, "") + customerId;
                const password = phone.slice(-4); // last 4 digits

                const userSql = `
                    INSERT INTO Users (username, password, role, customer_id)
                    VALUES (?, ?, 'CUSTOMER', ?)
                `;

                db.query(userSql, [username, password, customerId], (err3) => {
                    if (err3) {
                        return db.rollback(() => res.send(err3));
                    }

                    // 4️⃣ OPTIONAL: INITIAL TRANSACTION (account opening)
                    const txnSql = `
                        INSERT INTO Transaction_Table (amount, transaction_type, account_number)
                        VALUES (0, 'DEPOSIT', ?)
                    `;

                    db.query(txnSql, [accountNumber], (err4) => {
                        if (err4) {
                            return db.rollback(() => res.send(err4));
                        }
                    db.commit(err => {
    if (err) {
        console.log("COMMIT ERROR:", err);
        return db.rollback(() => res.send(err));
    }

    console.log("CUSTOMER CREATED SUCCESSFULLY");

    res.json({
        message: "Customer created successfully",
        username: username,
        password: password,
        account_number: accountNumber
    });
});
                        
                    });
                });
            });
        });
    });
});

app.put("/admin/updateCustomer/:id", (req, res) => {
    const { name, address, phone, email } = req.body;

    db.query(
        "UPDATE Customer SET name=?, address=?, phone=?, email=? WHERE customer_id=?",
        [name, address, phone, email, req.params.id],
        (err) => {
            if (err) return res.send(err);
            res.send("Customer updated");
        }
    );
});

app.delete("/admin/deleteCustomer/:id", (req, res) => {
    console.log("DELETE ID:", req.params.id);

    db.query(
        "DELETE FROM Customer WHERE customer_id=?",
        [req.params.id],
        (err, result) => {

            if (err) {
                console.log("DELETE ERROR:", err); // 🔥 KEY
                return res.send(err);
            }

            console.log("DELETE RESULT:", result);

            res.send("Customer deleted");
        }
    );
});

app.post("/deposit", (req, res) => {
    let { account_number, amount } = req.body;

    console.log("DEPOSIT:", account_number, amount);

    amount = parseFloat(amount);

    if (!account_number || isNaN(amount)) {
        return res.send("Invalid input");
    }

    db.query(
        "SELECT * FROM Account WHERE account_number=?",
        [account_number],
        (err, result) => {

            if (err) return res.send(err);

            if (result.length === 0) {
                return res.send("Account not found");
            }

            db.query(
                "UPDATE Account SET balance = balance + ? WHERE account_number=?",
                [amount, account_number],
                (err2) => {

                    if (err2) return res.send(err2);

                    db.query(
                        "INSERT INTO Transaction_Table (amount, transaction_type, account_number) VALUES (?, 'DEPOSIT', ?)",
                        [amount, account_number],
                        (err3) => {
                            if (err3) return res.send(err3);

                            res.send("Deposit successful");
                        }
                    );
                }
            );
        }
    );
});
app.post("/withdraw", (req, res) => {
    let { account_number, amount } = req.body;

    amount = parseFloat(amount);

    db.query(
        "SELECT balance FROM Account WHERE account_number=?",
        [account_number],
        (err, result) => {

            if (err) return res.send(err);

            if (!result.length) {
                return res.send("Account not found");
            }

            if (result[0].balance < amount) {
                return res.send("Insufficient balance");
            }

            db.query(
                "UPDATE Account SET balance = balance - ? WHERE account_number=?",
                [amount, account_number]
            );

            db.query(
                "INSERT INTO Transaction_Table (amount, transaction_type, account_number) VALUES (?, 'WITHDRAW', ?)",
                [amount, account_number]
            );

            res.send("Withdraw successful");
        }
    );
});
app.get("/admin/transactions", (req, res) => {
    const sql = `
    SELECT t.*, c.name 
    FROM Transaction_Table t
    JOIN Account a ON t.account_number = a.account_number
    JOIN Customer c ON a.customer_id = c.customer_id
    ORDER BY t.transaction_date DESC
    `;

    db.query(sql, (err, result) => {
        if (err) return res.send(err);
        res.json(result);
    });
});


// 💸 TRANSFER MONEY
app.post("/transfer", (req, res) => {
    let { from_account, to_account, amount } = req.body;

    amount = parseFloat(amount);

    if (!from_account || !to_account || isNaN(amount)) {
        return res.send("Invalid input");
    }

    if (from_account == to_account) {
        return res.send("Cannot transfer to same account");
    }

    db.beginTransaction(err => {
        if (err) return res.send(err);

        // 1️⃣ Check sender balance
        db.query(
            "SELECT balance FROM Account WHERE account_number=?",
            [from_account],
            (err1, result1) => {

                if (err1) return db.rollback(() => res.send(err1));

                if (result1.length === 0) {
                    return db.rollback(() => res.send("Sender account not found"));
                }

                if (result1[0].balance < amount) {
                    return db.rollback(() => res.send("Insufficient balance"));
                }

                // 2️⃣ Deduct from sender
                db.query(
                    "UPDATE Account SET balance = balance - ? WHERE account_number=?",
                    [amount, from_account],
                    (err2) => {

                        if (err2) return db.rollback(() => res.send(err2));

                        // 3️⃣ Add to receiver
                        db.query(
                            "UPDATE Account SET balance = balance + ? WHERE account_number=?",
                            [amount, to_account],
                            (err3, result3) => {

                                if (err3) return db.rollback(() => res.send(err3));

                                if (result3.affectedRows === 0) {
                                    return db.rollback(() => res.send("Receiver account not found"));
                                }

                                // 4️⃣ Insert transaction (SENDER)
                                db.query(
                                    "INSERT INTO Transaction_Table (amount, transaction_type, account_number) VALUES (?, 'TRANSFER', ?)",
                                    [amount, from_account]
                                );

                                // 5️⃣ Insert transaction (RECEIVER)
                                db.query(
                                    "INSERT INTO Transaction_Table (amount, transaction_type, account_number) VALUES (?, 'DEPOSIT', ?)",
                                    [amount, to_account]
                                );

                                db.commit(err => {
                                    if (err) {
                                        return db.rollback(() => res.send(err));
                                    }

                                    res.send("Transfer successful");
                                });
                            }
                        );
                    }
                );
            }
        );
    });
});



app.listen(3000, () => {
    console.log("Server running on port 3000");
});
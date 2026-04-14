//Updated backend authentication for admin credentials
const express = require('express');
const app = express();
const jwt = require('jsonwebtoken'); // Assuming we are using JWT for authentication

const authenticateAdmin = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.sendStatus(403);

    jwt.verify(token, process.env.JWT_SECRET, (err, admin) => {
        if (err) return res.sendStatus(403);

        req.admin = admin;
        next();
    });
};

app.use(authenticateAdmin);

// Other application code...

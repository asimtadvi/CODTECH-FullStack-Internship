const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const UserActivity = require("./models/UserActivity");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect("mongodb+srv://asimtadvo04:Asim%40123@productivitypulse.zndnamd.mongodb.net/productivityPulse?retryWrites=true&w=majority&appName=ProductivityPulse")
    .then(() => {
        console.log("MongoDB Connected Successfully");
    })
    .catch((err) => {
        console.log("MongoDB Connection Error:", err);
    });

// Home Route
app.get("/", (req, res) => {
    res.send("Productivity Pulse Backend Running Successfully");
});

// Save Activity Route
app.post("/api/activity", async (req, res) => {
    try {
        let { website, timeSpent } = req.body;
        console.log("Incoming Activity:", website, timeSpent);
        console.log("Saved to MongoDB:", website);

        if (!website || !timeSpent) {
            return res.status(400).json({
                message: "Invalid activity data"
            });
        }

        // Ignore useless/internal pages
        const blockedSites = [
            "chrome://",
            "chrome-extension://",
            "localhost",
            "127.0.0.1",
            "about:blank",
            "edge://",
            "newtab"
        ];

        const shouldBlock = blockedSites.some((blocked) =>
            website.toLowerCase().includes(blocked)
        );

        if (shouldBlock) {
            return res.json({
                message: "Ignored internal or local page"
            });
        }

        // Clean hostname
        try {
            website = new URL(website).hostname.replace("www.", "");
        } catch {
            return res.json({
                message: "Invalid URL skipped"
            });
        }

        // Ignore tiny accidental switches
        if (timeSpent < 2) {
            return res.json({
                message: "Ignored short duration"
            });
        }

        const productiveSites = [
            "github.com",
            "leetcode.com",
            "stackoverflow.com",
            "geeksforgeeks.org",
            "coursera.org",
            "udemy.com",
            "w3schools.com",
            "freecodecamp.org",
            "chat.openai.com"
        ];

        const category = productiveSites.some((site) =>
            website.includes(site)
        )
            ? "Productive"
            : "Unproductive";

        // Merge existing same website entry for cleaner analytics
        const existingSite = await UserActivity.findOne({
            website,
            category
        });

        if (existingSite) {
            existingSite.timeSpent += timeSpent;
            existingSite.date = new Date();

            await existingSite.save();
        } else {
            const newActivity = new UserActivity({
                website,
                timeSpent,
                category
            });

            await newActivity.save();
        }

        res.status(201).json({
            message: "Activity saved successfully",
            website,
            timeSpent,
            category
        });
    } catch (error) {
        console.log("Error saving activity:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Full Report Route
app.get("/api/report", async (req, res) => {
    try {
        const data = await UserActivity.find().sort({ date: -1 });

        res.status(200).json(data);
    } catch (error) {
        console.log("Error fetching report:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Weekly Analytics Route
app.get("/api/weekly-report", async (req, res) => {
    try {
        const data = await UserActivity.find();

        let productive = 0;
        let unproductive = 0;

        data.forEach((item) => {
            if (item.category === "Productive") {
                productive += item.timeSpent;
            } else {
                unproductive += item.timeSpent;
            }
        });

        const total = productive + unproductive;

        const productivityScore =
            total > 0
                ? ((productive / total) * 100).toFixed(1)
                : 0;

        res.status(200).json({
            productive,
            unproductive,
            total,
            productivityScore: `${productivityScore}%`
        });
    } catch (error) {
        console.log("Error generating weekly report:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Top Websites Route
app.get("/api/top-sites", async (req, res) => {
    try {
        const data = await UserActivity.aggregate([
            {
                $group: {
                    _id: "$website",
                    totalTime: { $sum: "$timeSpent" },
                    category: { $first: "$category" }
                }
            },
            {
                $sort: { totalTime: -1 }
            },
            {
                $limit: 10
            }
        ]);

        res.status(200).json(data);
    } catch (error) {
        console.log("Error fetching top sites:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Delete All Data Route (for testing/reset)
app.delete("/api/delete-all", async (req, res) => {
    try {
        await UserActivity.deleteMany({});

        res.status(200).json({
            message: "All activity deleted successfully"
        });
    } catch (error) {
        console.log("Error deleting data:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

app.get("/api/delete-all", async (req, res) => {
    try {
        await UserActivity.deleteMany({});

        res.status(200).json({
            message: "All activity deleted successfully"
        });
    } catch (error) {
        console.log("Error deleting data:", error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Server Start
const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
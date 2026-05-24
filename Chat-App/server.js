const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let chatHistory = [];
let onlineUsers = new Set();

io.on("connection", (socket) => {

    socket.on("join", (username) => {
        socket.username = username;

        onlineUsers.add(username);

        socket.emit("chatHistory", chatHistory);

        io.emit("onlineUsers", onlineUsers.size);

        io.emit("message", {
            user: "System",
            text: `${username} joined the chat`
        });
    });

    socket.on("chatMessage", (message) => {

        if (!socket.username) return;
        if (!message || !message.trim()) return;

        const newMessage = {
            user: socket.username,
            text: message.trim(),
            time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            })
        };

        chatHistory.push(newMessage);

        if (chatHistory.length > 100) {
            chatHistory.shift();
        }

        io.emit("message", newMessage);
    });

    socket.on("typing", (username) => {
        socket.broadcast.emit("typing", username);
    });

    socket.on("stopTyping", () => {
        socket.broadcast.emit("stopTyping");
    });

    socket.on("disconnect", () => {
        if (socket.username) {
            onlineUsers.delete(socket.username);

            io.emit("onlineUsers", onlineUsers.size);

            io.emit("message", {
                user: "System",
                text: `${socket.username} left the chat`
            });
        }
    });

});

server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
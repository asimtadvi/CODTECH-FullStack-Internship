document.addEventListener("DOMContentLoaded", () => {

    const socket = io();

    /* SCREENS */
    const joinScreen = document.getElementById("join-screen");
    const chatScreen = document.getElementById("chat-screen");

    /* JOIN */
    const usernameInput = document.getElementById("username-input");
    const joinBtn = document.getElementById("join-btn");

    /* PROFILE */
    const profileName = document.getElementById("profile-name");
    const profileAvatar = document.getElementById("profile-avatar");

    /* CHAT */
    const chatMessages = document.getElementById("chat-messages");
    const messageInput = document.getElementById("message-input");
    const sendBtn = document.getElementById("send-btn");
    const typingStatus = document.getElementById("typing-status");

    /* EXTRA */
    const logoutBtn = document.getElementById("logout-btn");
    const onlineCount = document.getElementById("online-count");

    /* EMOJI */
    const emojiBtn = document.getElementById("emoji-btn");
    const emojiPickerContainer = document.getElementById("emoji-picker-container");

    /* FILE */
    const fileInput = document.getElementById("file-input");

    let username = "";

    /* TIME */
    function getTime() {
        return new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    /* PROFILE */
    function updateProfile(user) {
        profileName.innerText = user;
        profileAvatar.innerText = user.charAt(0).toUpperCase();
    }

    /* JOIN */
    function joinChat(savedUser = null) {
        username = savedUser || usernameInput.value.trim();

        if (!username) {
            alert("Please enter your username!");
            return;
        }

        localStorage.setItem("skychatUsername", username);

        socket.emit("join", username);

        updateProfile(username);

        joinScreen.classList.add("hidden");
        chatScreen.classList.remove("hidden");

        logoutBtn.style.display = "block";

        messageInput.focus();
    }

    /* AUTO LOGIN */
    const savedUsername = localStorage.getItem("skychatUsername");

    if (savedUsername) {
        joinChat(savedUsername);
    } else {
        logoutBtn.style.display = "none";
    }

    /* DISPLAY MESSAGE */
    function displayMessage(data) {

        const messageDiv = document.createElement("div");
        messageDiv.classList.add("message");

        if (data.user === "System") {
            messageDiv.classList.add("system");
            messageDiv.innerHTML = `<span>${data.text}</span>`;
        }

        else if (data.user === username) {
            messageDiv.classList.add("self");
            messageDiv.innerHTML = `
                <strong>You</strong>
                <div>${data.text}</div>
                <small>${data.time || getTime()}</small>
            `;
        }

        else {
            messageDiv.classList.add("other");
            messageDiv.innerHTML = `
                <strong>${data.user}</strong>
                <div>${data.text}</div>
                <small>${data.time || getTime()}</small>
            `;
        }

        chatMessages.appendChild(messageDiv);

        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /* CHAT HISTORY */
    socket.on("chatHistory", (messages) => {
        chatMessages.innerHTML = "";

        messages.forEach(msg => {
            displayMessage(msg);
        });
    });

    /* SEND */
    function sendMessage() {
        const message = messageInput.value.trim();

        if (!message || !username) return;

        socket.emit("chatMessage", message);

        messageInput.value = "";

        socket.emit("stopTyping");

        messageInput.focus();
    }

    /* FILE SEND */
    fileInput.addEventListener("change", () => {

        const file = fileInput.files[0];

        if (!file) return;

        const fileMessage = `📎 File: ${file.name}`;

        socket.emit("chatMessage", fileMessage);

        fileInput.value = "";
    });

    /* EMOJI PICKER */
    const picker = new EmojiMart.Picker({
        theme: "light",
        previewPosition: "none",
        onEmojiSelect: (emoji) => {
            messageInput.value += emoji.native;
            messageInput.focus();
        }
    });

    emojiPickerContainer.appendChild(picker);

    emojiBtn.addEventListener("click", () => {
        emojiPickerContainer.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
        if (
            !emojiPickerContainer.contains(e.target) &&
            !emojiBtn.contains(e.target)
        ) {
            emojiPickerContainer.classList.add("hidden");
        }
    });

    /* TYPING */
    let typingTimeout;

    messageInput.addEventListener("input", () => {

        if (!username) return;

        socket.emit("typing", username);

        clearTimeout(typingTimeout);

        typingTimeout = setTimeout(() => {
            socket.emit("stopTyping");
        }, 1000);
    });

    socket.on("typing", (user) => {
        if (user !== username) {
            typingStatus.innerText = `${user} is typing...`;
        }
    });

    socket.on("stopTyping", () => {
        typingStatus.innerText = "Active now";
    });

    /* ONLINE USERS */
    socket.on("onlineUsers", (count) => {
        onlineCount.innerText = `${count} Online`;
    });

    /* LOGOUT */
    logoutBtn.addEventListener("click", () => {

        localStorage.removeItem("skychatUsername");

        username = "";

        joinScreen.classList.remove("hidden");
        chatScreen.classList.add("hidden");

        logoutBtn.style.display = "none";

        usernameInput.value = "";

        profileName.innerText = "Guest";
        profileAvatar.innerText = "G";

        typingStatus.innerText = "Active now";

        emojiPickerContainer.classList.add("hidden");

        usernameInput.focus();
    });

    /* EVENTS */
    joinBtn.addEventListener("click", () => {
        joinChat();
    });

    usernameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            joinChat();
        }
    });

    sendBtn.addEventListener("click", () => {
        sendMessage();
    });

    messageInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            sendMessage();
        }
    });

    /* RECEIVE */
    socket.on("message", (data) => {
        displayMessage(data);
    });

});
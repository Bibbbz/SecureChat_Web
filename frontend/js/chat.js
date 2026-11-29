const currentUser = localStorage.getItem("username") || "omar";

const messagesBox = document.getElementById("messages");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const statusLabel = document.getElementById("status");
const currentUserLabel = document.getElementById("current-user");
const logoutBtn = document.getElementById("logout-btn");

currentUserLabel.textContent = currentUser;

function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMessage(message) {
  const bubble = document.createElement("div");
  bubble.className = "message";
  if (message.sender === currentUser) {
    bubble.classList.add("mine");
  }

  const meta = document.createElement("div");
  meta.className = "message-meta";

  const sender = document.createElement("span");
  sender.className = "message-sender";
  sender.textContent = message.sender;

  const time = document.createElement("time");
  time.dateTime = message.sent_at;
  time.textContent = formatTime(message.sent_at);

  meta.append(sender, time);

  const text = document.createElement("p");
  text.className = "message-text";
  text.textContent = message.text;

  bubble.append(meta, text);
  messagesBox.appendChild(bubble);
}

function scrollToBottom() {
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

async function loadMessages() {
  try {
    const response = await fetch("/api/messages");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not load messages");
    }

    messagesBox.replaceChildren();
    data.messages.forEach(renderMessage);
    scrollToBottom();
    statusLabel.textContent = `${data.count} messages`;
  } catch (err) {
    statusLabel.textContent = "Error: " + err.message;
  }
}

async function sendMessage(text) {
  const response = await fetch("/api/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender: currentUser, text })
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not send message");
  }
  return data.message;
}

messageForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (text === "") return;

  try {
    const saved = await sendMessage(text);
    renderMessage(saved);
    scrollToBottom();
    messageInput.value = "";
    statusLabel.textContent = "Sent";
  } catch (err) {
    statusLabel.textContent = "Error: " + err.message;
  }
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("username");
  window.location.href = "index.html";
});

loadMessages();
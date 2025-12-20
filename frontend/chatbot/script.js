"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
const messageHistory = document.getElementById('message-history');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const addMessageToHistory = (sender, text) => {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', sender);
    messageElement.textContent = text;
    messageHistory.appendChild(messageElement);
    messageHistory.scrollTop = messageHistory.scrollHeight; // Auto-scroll to bottom
};
const handleSend = () => __awaiter(void 0, void 0, void 0, function* () {
    const question = userInput.value.trim();
    if (!question)
        return;
    addMessageToHistory('user', question);
    userInput.value = '';
    sendButton.disabled = true;
    // Show loading indicator
    const loadingElement = document.createElement('div');
    loadingElement.classList.add('message', 'bot');
    loadingElement.textContent = '...';
    messageHistory.appendChild(loadingElement);
    messageHistory.scrollTop = messageHistory.scrollHeight;
    try {
        const res = yield fetch("/query", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question }),
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = yield res.json();
        const botAnswer = data.answer || "Sorry, I didn't get a proper answer from the backend.";
        // Remove loading indicator
        messageHistory.removeChild(loadingElement);
        addMessageToHistory('bot', botAnswer);
    }
    catch (err) {
        // Remove loading indicator
        messageHistory.removeChild(loadingElement);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        addMessageToHistory('bot', `Sorry, something went wrong while connecting to the backend: ${errorMessage}`);
    }
    finally {
        sendButton.disabled = false;
        userInput.focus();
    }
});
sendButton.addEventListener('click', handleSend);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSend();
    }
});

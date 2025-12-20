const messageHistory = document.getElementById('message-history')!;
const userInput = document.getElementById('user-input') as HTMLInputElement;
const sendButton = document.getElementById('send-button') as HTMLButtonElement;

type Message = {
    text: string;
    sender: 'user' | 'bot';
};

const addMessageToHistory = (sender: 'user' | 'bot', text: string) => {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', sender);
    messageElement.textContent = text;
    messageHistory.appendChild(messageElement);
    messageHistory.scrollTop = messageHistory.scrollHeight; // Auto-scroll to bottom
};

const handleSend = async () => {
    const question = userInput.value.trim();
    if (!question) return;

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
        const res = await fetch("/query", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question }),
        });

        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        const botAnswer = data.answer || "Sorry, I didn't get a proper answer from the backend.";
        
        // Remove loading indicator
        messageHistory.removeChild(loadingElement);
        addMessageToHistory('bot', botAnswer);

    } catch (err) {
        // Remove loading indicator
        messageHistory.removeChild(loadingElement);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        addMessageToHistory('bot', `Sorry, something went wrong while connecting to the backend: ${errorMessage}`);
    } finally {
        sendButton.disabled = false;
        userInput.focus();
    }
};

sendButton.addEventListener('click', handleSend);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSend();
    }
});

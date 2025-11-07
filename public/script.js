document.addEventListener('DOMContentLoaded', () => {
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');
  const submitButton = chatForm.querySelector('button');

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const userMessage = userInput.value.trim();
    if (!userMessage) {
      return;
    }

    appendMessage('user', userMessage);
    userInput.value = '';
    setFormDisabled(true);

    const typingIndicator = showTypingIndicator();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: userMessage }],
        }),
      });

      typingIndicator.remove();

      if (!response.ok) {
        appendMessage('bot', 'Failed to get response from server.');
        return;
      }

      const data = await response.json();

      if (data.result) {
        appendStreamedMessage('bot', data.result);
      } else {
        appendMessage('bot', 'Sorry, no response received.');
      }
    } catch (error) {
      console.error('Error:', error);
      typingIndicator.remove();
      appendMessage('bot', 'Failed to get response from server.');
    } finally {
      setFormDisabled(false);
    }
  });

  function setFormDisabled(disabled) {
    userInput.disabled = disabled;
    submitButton.disabled = disabled;
  }

  function appendMessage(role, content) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', `${role}-message`);
    if (role === 'bot') {
      messageElement.innerHTML = marked.parse(content);
    } else {
      messageElement.textContent = content;
    }
    chatBox.appendChild(messageElement);
    scrollToBottom();
    return messageElement;
  }

  function showTypingIndicator() {
    const typingIndicator = document.createElement('div');
    typingIndicator.classList.add('message', 'bot-message');
    typingIndicator.innerHTML = `
      <div class="typing-indicator">
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;
    chatBox.appendChild(typingIndicator);
    scrollToBottom();
    return typingIndicator;
  }

  function appendStreamedMessage(role, text) {
    const messageElement = appendMessage(role, '');
    let content = '';
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        content += text.charAt(index);
        messageElement.innerHTML = marked.parse(content);
        index++;
        scrollToBottom();
      } else {
        clearInterval(interval);
        const endMarker = document.createElement('div');
        endMarker.classList.add('end-marker-wrapper');
        endMarker.title = 'Response finished';
        endMarker.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-check-circle">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        `;
        messageElement.appendChild(endMarker);
      }
    }, 20);
  }

  function scrollToBottom() {
    const threshold = 100; // pixels
    const isScrolledToBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < threshold;

    if (isScrolledToBottom) {
      chatBox.scrollTop = chatBox.scrollHeight;
    }
  }
});
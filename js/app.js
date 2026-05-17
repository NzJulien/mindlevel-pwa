/* ═══════════════════════════════════════════════════════
   mindlevel — App JavaScript
   Handles: navigation, AI chat (Anthropic API), voice mode,
   document upload simulation, flashcards, library
═══════════════════════════════════════════════════════ */

'use strict';

/* ─── CONFIG ─── */
const CONFIG = {
  // Replace with your actual API key or load from a backend proxy
  // DO NOT commit real API keys to version control
  API_KEY: '',       // Set your Anthropic API key here (or use backend proxy)
  USE_BACKEND: true, // Set false to call Anthropic directly (not recommended for prod)
  BACKEND_URL: 'http://localhost:8000/api',
  MODEL: 'claude-sonnet-4-20250514',
};

/* ─── Sample data ─── */
const SAMPLE_DOCS = [
  { id: 1, title: 'Quantum Mechanics — Chapter 3', type: 'PDF', size: '2.4 MB', date: '2 hours ago', tags: ['Physics', 'Chapter 3'], status: 'Processed' },
  { id: 2, title: 'Biology 101 Lecture Notes', type: 'DOCX', size: '840 KB', date: 'Yesterday', tags: ['Biology', 'Lecture'], status: 'Processed' },
  { id: 3, title: 'History of Renaissance Art', type: 'DOCX', size: '1.2 MB', date: '3 days ago', tags: ['History', 'Art'], status: 'Processed' },
  { id: 4, title: 'Calculus: Derivatives & Integrals', type: 'PDF', size: '3.1 MB', date: 'Last week', tags: ['Math', 'Calculus'], status: 'Processed' },
];

const SAMPLE_FLASHCARDS = [
  { front: 'What is the Heisenberg Uncertainty Principle?', back: 'It is impossible to simultaneously know both the exact position and exact momentum of a particle. The more precisely one property is measured, the less precisely the other can be known: Δx·Δp ≥ ℏ/2' },
  { front: 'Define wave function in quantum mechanics.', back: 'A mathematical description of the quantum state of a system. It encodes probabilities for all possible measurement outcomes. Represented by ψ (psi). |ψ|² gives the probability density.' },
  { front: "What is Schrödinger's cat thought experiment?", back: "A paradox illustrating quantum superposition: a cat in a sealed box with a radioactive atom is simultaneously alive and dead until observed. Demonstrates the Copenhagen interpretation's measurement problem." },
  { front: 'What does wave-particle duality mean?', back: 'All quantum entities exhibit both wave-like and particle-like properties. Which behavior is observed depends on the experimental setup. Demonstrated by the double-slit experiment.' },
  { front: 'Define quantum entanglement.', back: "Two particles become correlated such that the quantum state of each can't be described independently. Measuring one instantly determines the other's state, regardless of distance." },
  { front: 'What is a quantum superposition?', back: 'A quantum system can exist in multiple states simultaneously until measured. The system is in a linear combination of all possible states. Measurement collapses the superposition into one definite state.' },
  { front: 'What is the Pauli Exclusion Principle?', back: 'No two fermions (electrons, protons, neutrons) in a quantum system can occupy the same quantum state simultaneously. Explains the structure of atoms and the periodic table.' },
  { front: 'Define photon.', back: 'A quantum of electromagnetic radiation (light). A massless particle carrying energy E = hf, where h is Planck\'s constant and f is frequency. Exhibits both wave and particle properties.' },
];

const LIBRARY_ITEMS = [
  { icon: '📄', title: 'Quantum Mechanics — Chapter 3.pdf', meta: 'PDF · 2.4 MB · Physics', badge: 'PDF', date: '2h ago' },
  { icon: '💬', title: 'Chat: Wave-particle duality', meta: 'AI Chat · 12 messages', badge: 'CHAT', date: 'Today' },
  { icon: '⚡', title: 'Flashcard Deck: Quantum Mechanics', meta: '8 cards · 68% mastered', badge: 'DECK', date: 'Today' },
  { icon: '📄', title: 'Biology 101 Lecture Notes.docx', meta: 'DOCX · 840 KB · Biology', badge: 'DOCX', date: 'Yesterday' },
  { icon: '💬', title: 'Chat: Cellular respiration steps', meta: 'AI Chat · 6 messages', badge: 'CHAT', date: 'Yesterday' },
  { icon: '📝', title: 'Summary: Renaissance Art (Short)', meta: 'Generated notes · 420 words', badge: 'NOTE', date: '3 days ago' },
  { icon: '📄', title: 'History of Renaissance Art.docx', meta: 'DOCX · 1.2 MB · History', badge: 'DOCX', date: '3 days ago' },
  { icon: '🎙️', title: 'Lecture Recording — Biology 101', meta: 'Voice transcript · 34 min', badge: 'VOICE', date: '3 days ago' },
];

/* ─── State ─── */
const state = {
  currentPage: 'dashboard',
  chatHistory: [],
  currentDocContext: 'Quantum Mechanics — Chapter 3',
  isRecording: false,
  recordingTimer: null,
  recordingSeconds: 0,
  recognition: null,
  currentFlashcard: 0,
  flashcardFlipped: false,
  flashcardStats: { correct: 0, wrong: 0 },
  uploadSimProgress: null,
};

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initNav();
  initDashboard();
  initChat();
  initVoice();
  initDocuments();
  initFlashcards();
  initLibrary();
  initSearch();
  initMobile();
  buildWaveformBars();
  updateGreeting();
});

/* ══════════════════════════════════════
   LOADER
══════════════════════════════════════ */
function initLoader() {
  const loader = document.getElementById('loader');
  setTimeout(() => {
    loader.classList.add('hidden');
    setTimeout(() => loader.remove(), 700);
  }, 2000);
}

/* ══════════════════════════════════════
   NAVIGATION
══════════════════════════════════════ */
function initNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const page = item.dataset.page;
      navigateTo(page);
      // Close mobile sidebar
      closeMobileSidebar();
    });
  });

  // Quick action cards on dashboard
  document.querySelectorAll('.quick-action-card').forEach(card => {
    card.addEventListener('click', () => {
      navigateTo(card.dataset.action);
    });
  });
}

function navigateTo(page) {
  // Map aliases
  const pageMap = { upload: 'documents', flash: 'flashcards' };
  page = pageMap[page] || page;

  if (!document.getElementById(`page-${page}`)) return;

  // Update active nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  // Swap visible page
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const newPage = document.getElementById(`page-${page}`);
  if (newPage) {
    newPage.classList.add('active');
    state.currentPage = page;
  }

  // "View all" buttons in dashboard
  document.querySelectorAll('[data-page]').forEach(el => {
    if (el.tagName === 'BUTTON') {
      el.addEventListener('click', () => navigateTo(el.dataset.page));
    }
  });
}

/* ══════════════════════════════════════
   DASHBOARD
══════════════════════════════════════ */
function initDashboard() {
  // Activity item buttons
  document.querySelectorAll('.activity-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      openDocModal('Quantum Mechanics — Chapter 3');
    });
  });
}

function updateGreeting() {
  const h = new Date().getHours();
  let g = 'Good morning ☀️';
  if (h >= 12 && h < 17) g = 'Good afternoon 🌤️';
  else if (h >= 17 && h < 21) g = 'Good evening 🌙';
  else if (h >= 21 || h < 5) g = 'Late night grind 🌑';
  const el = document.querySelector('.page-eyebrow');
  if (el) el.textContent = g;
}

/* ══════════════════════════════════════
   AI CHAT
══════════════════════════════════════ */
function initChat() {
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('sendBtn');
  const newChatBtn = document.getElementById('newChatBtn');
  const mobileNewChat = document.getElementById('mobileNewChat');

  // Auto-resize textarea
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
  });

  // Send on Enter (Shift+Enter for new line)
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });

  sendBtn.addEventListener('click', sendChatMessage);

  // Suggestion chips
  document.querySelectorAll('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.prompt;
      sendChatMessage();
    });
  });

  newChatBtn?.addEventListener('click', startNewChat);
  mobileNewChat?.addEventListener('click', () => {
    navigateTo('chat');
    startNewChat();
  });

  // Chat sessions
  document.querySelectorAll('.chat-session').forEach(session => {
    session.addEventListener('click', () => {
      document.querySelectorAll('.chat-session').forEach(s => s.classList.remove('active'));
      session.classList.add('active');
    });
  });

  // Voice input button
  document.getElementById('voiceInputBtn')?.addEventListener('click', () => {
    navigateTo('voice');
  });
}

async function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  input.style.height = 'auto';

  // Append user message
  appendMessage('user', text);
  state.chatHistory.push({ role: 'user', content: text });

  // Show typing indicator
  showTyping(true);
  scrollChat();

  try {
    const reply = await callAI(text);
    showTyping(false);
    appendMessage('ai', reply);
    state.chatHistory.push({ role: 'assistant', content: reply });
    scrollChat();
  } catch (err) {
    showTyping(false);
    appendMessage('ai', '⚠️ Could not connect to AI. Please check your API configuration in `js/app.js`.');
    console.error('AI Error:', err);
  }
}

/**
 * Call AI — tries backend proxy first, falls back to direct Anthropic API
 */
async function callAI(userMessage) {
  const systemPrompt = `You are mindlevel, a brilliant AI study companion for students. You help with understanding concepts, generating summaries, creating flashcards, quizzes, and explaining academic topics in a clear, engaging way.

Current document context: "${state.currentDocContext}"

Guidelines:
- Be educational, clear, and encouraging
- Use bold text for key terms
- Structure longer explanations with clear sections
- Keep responses focused and valuable for studying
- If generating flashcards, format them as Q: ... / A: ...`;

  const messages = [
    ...state.chatHistory.slice(-10), // Last 10 messages for context
    { role: 'user', content: userMessage }
  ];

  // Option 1: Use backend proxy (recommended)
  if (CONFIG.USE_BACKEND) {
    const res = await fetch(`${CONFIG.BACKEND_URL}/chat/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage, history: state.chatHistory.slice(-10), context: state.currentDocContext }),
    });
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const data = await res.json();
    return data.response || data.content || 'No response received.';
  }

  // Option 2: Direct Anthropic API (for dev only - exposes API key)
  if (!CONFIG.API_KEY) {
    return simulateAIResponse(userMessage);
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CONFIG.API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CONFIG.MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || 'No response.';
}

/** Fallback simulation when no API key is set */
function simulateAIResponse(message) {
  const responses = {
    default: `I'd be happy to help you understand that! 

This is a simulated response — to enable real AI responses, configure your API key in \`js/app.js\` (set \`CONFIG.API_KEY\`) or connect to the Django backend.

**To set up real AI:**
1. Add your Anthropic API key to \`.env\`: \`ANTHROPIC_API_KEY=sk-ant-...\`
2. Start the Django backend
3. Set \`CONFIG.USE_BACKEND = true\` in app.js`,
    summary: `**Summary of ${state.currentDocContext}**

This document covers the fundamental principles of quantum mechanics, including wave functions, the uncertainty principle, and quantum superposition.

**Key Concepts:**
- Wave-particle duality
- Heisenberg Uncertainty Principle  
- Schrödinger equation
- Quantum measurement problem`,
    flashcard: `Here are 3 flashcards from this material:

**Q:** What is the Heisenberg Uncertainty Principle?
**A:** It states that you cannot simultaneously know both the exact position and exact momentum of a particle.

**Q:** What is quantum superposition?
**A:** A particle exists in multiple states simultaneously until observed/measured.

**Q:** Define wave function.
**A:** A mathematical description encoding all possible quantum states and their probabilities.`,
  };

  const lower = message.toLowerCase();
  if (lower.includes('summarize') || lower.includes('summary')) return responses.summary;
  if (lower.includes('flashcard')) return responses.flashcard;
  return responses.default;
}

function appendMessage(type, content) {
  const container = document.getElementById('chatMessages');
  const isAI = type === 'ai';

  const row = document.createElement('div');
  row.className = `msg-row ${isAI ? 'ai-row' : 'user-row'}`;
  row.style.animation = 'fadeUp 0.3s ease both';

  const bubble = document.createElement('div');
  bubble.className = `msg-bubble ${isAI ? 'ai-bubble' : 'user-bubble'}`;

  // Format content: convert **bold** and newlines
  const formatted = content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  bubble.innerHTML = `<p>${formatted}</p>`;

  if (isAI) {
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar ai-avatar';
    avatar.textContent = 'M';
    row.appendChild(avatar);
  }

  row.appendChild(bubble);
  container.insertBefore(row, document.getElementById('typingIndicator'));
}

function showTyping(show) {
  document.getElementById('typingIndicator').style.display = show ? 'flex' : 'none';
}

function scrollChat() {
  const container = document.getElementById('chatMessages');
  setTimeout(() => container.scrollTop = container.scrollHeight, 50);
}

function startNewChat() {
  const container = document.getElementById('chatMessages');
  state.chatHistory = [];
  // Keep only the welcome message
  const msgs = container.querySelectorAll('.msg-row:not(:first-child)');
  msgs.forEach(m => m.remove());
  showToast('New chat started', 'success');
}

/* ══════════════════════════════════════
   VOICE MODE
══════════════════════════════════════ */
function initVoice() {
  const recordBtn = document.getElementById('recordBtn');
  recordBtn.addEventListener('click', toggleRecording);

  document.getElementById('copyTranscript')?.addEventListener('click', () => {
    const text = document.getElementById('transcriptText').textContent;
    navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!', 'success'));
  });

  document.getElementById('summarizeVoice')?.addEventListener('click', () => {
    const text = document.getElementById('transcriptText').textContent;
    if (text) {
      navigateTo('chat');
      document.getElementById('chatInput').value = `Summarize this transcript: "${text.slice(0,500)}..."`;
      showToast('Moved to chat — ready to summarize!', 'info');
    }
  });

  document.getElementById('chatVoice')?.addEventListener('click', () => {
    navigateTo('chat');
  });

  document.getElementById('flashcardsVoice')?.addEventListener('click', () => {
    navigateTo('flashcards');
    showToast('Generating flashcards from transcript…', 'info');
  });
}

function toggleRecording() {
  if (state.isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  state.isRecording = true;
  const btn = document.getElementById('recordBtn');
  const viz = document.getElementById('voiceVisualizer');
  const status = document.getElementById('voiceStatus');
  const timer = document.getElementById('voiceTimer');
  const micIcon = document.getElementById('micIcon');
  const stopIcon = document.getElementById('stopIcon');

  btn.classList.add('recording');
  viz.classList.add('recording');
  status.textContent = 'Recording… speak clearly';
  timer.style.display = 'block';
  micIcon.style.display = 'none';
  stopIcon.style.display = 'block';

  state.recordingSeconds = 0;
  updateTimer();
  state.recordingTimer = setInterval(updateTimer, 1000);

  // Animate waveform
  animateWaveform();

  // Web Speech API
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    state.recognition = new SR();
    state.recognition.continuous = true;
    state.recognition.interimResults = true;
    state.recognition.lang = 'en-US';

    let finalText = '';
    state.recognition.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + ' ';
        else interim = t;
      }
      document.getElementById('transcriptText').textContent = finalText + interim;
    };

    state.recognition.onerror = () => {
      showToast('Microphone access denied or not available', 'error');
      stopRecording();
    };

    state.recognition.start();
  } else {
    // Simulate transcript for demo
    simulateTranscript();
  }
}

function stopRecording() {
  state.isRecording = false;
  const btn = document.getElementById('recordBtn');
  const viz = document.getElementById('voiceVisualizer');
  const status = document.getElementById('voiceStatus');
  const micIcon = document.getElementById('micIcon');
  const stopIcon = document.getElementById('stopIcon');

  btn.classList.remove('recording');
  viz.classList.remove('recording');
  status.textContent = 'Recording complete!';
  micIcon.style.display = 'block';
  stopIcon.style.display = 'none';

  clearInterval(state.recordingTimer);

  if (state.recognition) {
    state.recognition.stop();
    state.recognition = null;
  }

  // Stop waveform animation
  stopWaveform();

  const transcript = document.getElementById('transcriptText').textContent.trim();
  if (transcript) {
    document.getElementById('transcriptPanel').style.display = 'block';
    showToast('Transcription complete!', 'success');
  }
}

function updateTimer() {
  state.recordingSeconds++;
  const m = Math.floor(state.recordingSeconds / 60).toString().padStart(2, '0');
  const s = (state.recordingSeconds % 60).toString().padStart(2, '0');
  document.getElementById('voiceTimer').textContent = `${m}:${s}`;
}

function simulateTranscript() {
  const texts = [
    "Today in lecture we covered the fundamental principles of wave-particle duality...",
    " Professor mentioned that light can behave as both a wave and a particle depending on the experiment.",
    " The double-slit experiment is the classic demonstration of this phenomenon.",
    " When we observe which slit the electron passes through, the interference pattern disappears.",
    " This suggests that observation itself affects the quantum system."
  ];
  let i = 0;
  const interval = setInterval(() => {
    if (!state.isRecording || i >= texts.length) { clearInterval(interval); return; }
    const current = document.getElementById('transcriptText').textContent;
    document.getElementById('transcriptText').textContent = current + texts[i];
    i++;
  }, 1200);
}

/* ─── Waveform ─── */
function buildWaveformBars() {
  const container = document.getElementById('waveformBars');
  if (!container) return;
  for (let i = 0; i < 48; i++) {
    const bar = document.createElement('div');
    bar.className = 'wave-bar';
    bar.style.height = `${4 + Math.random() * 8}px`;
    container.appendChild(bar);
  }
}

let waveInterval = null;
function animateWaveform() {
  const bars = document.querySelectorAll('.wave-bar');
  waveInterval = setInterval(() => {
    if (!state.isRecording) return;
    bars.forEach(bar => {
      const h = state.isRecording ? (4 + Math.random() * 50) : (4 + Math.random() * 8);
      bar.style.height = `${h}px`;
    });
  }, 80);
}

function stopWaveform() {
  clearInterval(waveInterval);
  document.querySelectorAll('.wave-bar').forEach(bar => {
    bar.style.height = `${4 + Math.random() * 8}px`;
  });
}

/* ══════════════════════════════════════
   DOCUMENTS
══════════════════════════════════════ */
function initDocuments() {
  renderDocCards();

  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const uploadTrigger = document.getElementById('uploadTrigger');

  // Click to upload
  uploadTrigger.addEventListener('click', () => fileInput.click());
  uploadZone.addEventListener('click', e => {
    if (e.target.tagName !== 'LABEL') fileInput.click();
  });

  fileInput.addEventListener('change', e => {
    const files = Array.from(e.target.files);
    if (files.length) handleFileUpload(files[0]);
    fileInput.value = '';
  });

  // Drag & drop
  uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
  uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(f => /\.(pdf|docx)$/i.test(f.name));
    if (files.length) handleFileUpload(files[0]);
    else showToast('Please upload a PDF or DOCX file', 'error');
  });

  // View toggle
  document.querySelectorAll('.vt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.vt-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const grid = document.getElementById('docsGrid');
      if (btn.dataset.view === 'list') grid.style.gridTemplateColumns = '1fr';
      else grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(240px, 1fr))';
    });
  });
}

function renderDocCards() {
  const grid = document.getElementById('docsGrid');
  grid.innerHTML = SAMPLE_DOCS.map(doc => `
    <div class="doc-card" data-id="${doc.id}">
      <div class="doc-type-badge">${doc.type}</div>
      <div class="doc-title">${doc.title}</div>
      <div class="doc-meta">${doc.size} · ${doc.date}</div>
      <div class="doc-tags">${doc.tags.map(t => `<span class="doc-tag">${t}</span>`).join('')}</div>
      <div class="doc-actions">
        <button class="doc-action-btn" onclick="openDocModal('${doc.title}')">View</button>
        <button class="doc-action-btn" onclick="chatWithDoc('${doc.title}')">Chat</button>
      </div>
    </div>
  `).join('');
}

function handleFileUpload(file) {
  const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!validTypes.includes(file.type) && !/\.(pdf|docx)$/i.test(file.name)) {
    showToast('Unsupported file type. Please use PDF or DOCX.', 'error');
    return;
  }

  const progress = document.getElementById('uploadProgress');
  const fileName = document.getElementById('uploadFileName');
  const status = document.getElementById('uploadStatus');
  const bar = document.getElementById('upBar');

  fileName.textContent = file.name;
  status.textContent = 'Uploading…';
  progress.style.display = 'block';
  bar.style.width = '0%';

  // Simulate upload + processing steps
  const steps = [
    { pct: 20, label: 'Extracting text…', stepId: 'step-extract' },
    { pct: 45, label: 'Generating summary…', stepId: 'step-summary' },
    { pct: 70, label: 'Creating flashcards…', stepId: 'step-flash' },
    { pct: 90, label: 'Building quiz…', stepId: 'step-quiz' },
    { pct: 100, label: 'Complete!', stepId: null },
  ];

  let stepIdx = 0;
  const run = () => {
    if (stepIdx >= steps.length) {
      status.textContent = '✓ Processed';
      showToast(`"${file.name}" processed successfully!`, 'success');
      // Add to docs
      SAMPLE_DOCS.unshift({ id: Date.now(), title: file.name.replace(/\.[^/.]+$/, ''), type: file.name.split('.').pop().toUpperCase(), size: formatSize(file.size), date: 'Just now', tags: ['New'], status: 'Processed' });
      renderDocCards();
      setTimeout(() => { progress.style.display = 'none'; }, 2000);
      return;
    }
    const step = steps[stepIdx];
    bar.style.width = step.pct + '%';
    status.textContent = step.label;

    // Mark steps
    document.querySelectorAll('.up-step').forEach((el, i) => {
      if (i < stepIdx) { el.classList.add('done'); el.classList.remove('active'); }
      else if (i === stepIdx) { el.classList.add('active'); el.classList.remove('done'); }
      else { el.classList.remove('active', 'done'); }
    });

    stepIdx++;
    setTimeout(run, 900 + Math.random() * 400);
  };
  setTimeout(run, 300);
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/* ══════════════════════════════════════
   DOCUMENT MODAL
══════════════════════════════════════ */
function openDocModal(title) {
  const modal = document.getElementById('docModal');
  document.getElementById('modalDocTitle').textContent = title;
  const loading = document.getElementById('modalLoading');
  const content = document.getElementById('modalContent');
  const text = document.getElementById('modalText');

  loading.style.display = 'flex';
  content.style.display = 'none';
  modal.style.display = 'flex';

  // Simulate AI processing
  setTimeout(() => {
    loading.style.display = 'none';
    content.style.display = 'block';
    text.innerHTML = `
      <p>This document explores the core principles of quantum mechanics with a focus on wave-particle duality, the uncertainty principle, and the mathematical formalism of quantum states.</p>
      <p><strong>Chapter Overview:</strong> The chapter begins with a historical introduction to quantum theory, tracing its development from Planck's blackbody radiation formula through Einstein's photoelectric effect to de Broglie's matter waves.</p>
      <p><strong>Key Equations Covered:</strong></p>
      <ul style="list-style:disc;padding-left:20px;color:var(--text-2);margin:10px 0;line-height:2">
        <li>Schrödinger equation: iℏ∂ψ/∂t = Ĥψ</li>
        <li>Uncertainty principle: Δx·Δp ≥ ℏ/2</li>
        <li>de Broglie wavelength: λ = h/p</li>
      </ul>
      <p><strong>Recommended Focus:</strong> Sections 3.2–3.4 on measurement and the Copenhagen interpretation are essential for upcoming exams.</p>
    `;
  }, 1400);

  // Tab switching
  document.querySelectorAll('.modal-tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      loading.style.display = 'flex';
      content.style.display = 'none';
      loadTabContent(tab.dataset.tab, title);
    };
  });
}

function loadTabContent(tab, title) {
  const loading = document.getElementById('modalLoading');
  const content = document.getElementById('modalContent');
  const text = document.getElementById('modalText');
  const contents = {
    summary: `<p>This chapter introduces quantum mechanics fundamentals: wave-particle duality, the Schrödinger equation, and the uncertainty principle. It builds from classical mechanics, explaining why quantum theory was necessary and how it differs from Newtonian physics.</p>`,
    keypoints: `<ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:10px">
      ${['Wave-particle duality: all matter exhibits both properties','Heisenberg Uncertainty: Δx·Δp ≥ ℏ/2','Schrödinger equation governs quantum state evolution','Copenhagen interpretation: measurement collapses wave function','Quantum superposition allows simultaneous states','Entanglement connects particles non-locally'].map(p => `<li style="display:flex;gap:10px;align-items:flex-start;padding:10px 14px;background:var(--bg-3);border:1px solid var(--border);border-radius:8px;font-size:0.88rem;color:var(--text)"><span style="color:rgba(255,255,255,0.4);font-size:0.7rem;margin-top:3px">●</span>${p}</li>`).join('')}
    </ul>`,
    flashcards: `<p style="color:var(--text-2);font-size:0.88rem;margin-bottom:16px">8 flashcards generated from this document</p>
    <div style="display:flex;flex-direction:column;gap:8px">${SAMPLE_FLASHCARDS.slice(0,4).map(f => `<div style="padding:14px;background:var(--bg-3);border:1px solid var(--border);border-radius:10px"><div style="font-size:0.72rem;color:var(--text-3);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.08em">Q</div><div style="font-size:0.88rem;color:var(--text);margin-bottom:10px;font-weight:500">${f.front}</div><div style="font-size:0.72rem;color:var(--text-3);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.08em">A</div><div style="font-size:0.85rem;color:var(--text-2)">${f.back}</div></div>`).join('')}</div>`,
    quiz: `<div style="display:flex;flex-direction:column;gap:16px">
      <div style="padding:18px;background:var(--bg-3);border:1px solid var(--border);border-radius:12px">
        <div style="font-size:0.88rem;font-weight:600;color:var(--white);margin-bottom:14px">1. What does the Heisenberg Uncertainty Principle state?</div>
        ${['You cannot know the spin and charge simultaneously','You cannot know both exact position and momentum','Light speed is uncertain in a medium','Energy is always uncertain at quantum scales'].map((opt, i) => `<label style="display:flex;gap:10px;align-items:center;padding:8px 10px;margin-bottom:6px;border:1px solid var(--border);border-radius:7px;cursor:pointer;font-size:0.85rem;color:var(--text-2)"><input type="radio" name="q1" style="accent-color:white"> ${opt}</label>`).join('')}
      </div>
    </div>`,
  };

  setTimeout(() => {
    loading.style.display = 'none';
    content.style.display = 'block';
    text.innerHTML = contents[tab] || contents.summary;
  }, 800);
}

// Close modal
document.getElementById('closeModal')?.addEventListener('click', () => {
  document.getElementById('docModal').style.display = 'none';
});
document.getElementById('docModal')?.addEventListener('click', e => {
  if (e.target === document.getElementById('docModal')) document.getElementById('docModal').style.display = 'none';
});
document.getElementById('chatWithDoc')?.addEventListener('click', () => {
  document.getElementById('docModal').style.display = 'none';
  navigateTo('chat');
});
document.getElementById('exportMd')?.addEventListener('click', () => showToast('Exported as Markdown!', 'success'));
document.getElementById('exportPdf')?.addEventListener('click', () => showToast('Exporting as PDF…', 'info'));

window.openDocModal = openDocModal;
window.chatWithDoc = (title) => {
  state.currentDocContext = title;
  document.querySelector('.chat-context-pill').textContent = title;
  navigateTo('chat');
};

/* ══════════════════════════════════════
   FLASHCARDS
══════════════════════════════════════ */
function initFlashcards() {
  const card = document.getElementById('flashcard');
  const flipBtn = document.getElementById('fcFlip');
  const correctBtn = document.getElementById('fcCorrect');
  const wrongBtn = document.getElementById('fcWrong');

  card.addEventListener('click', flipCard);
  flipBtn.addEventListener('click', flipCard);
  correctBtn.addEventListener('click', () => nextCard(true));
  wrongBtn.addEventListener('click', () => nextCard(false));

  document.getElementById('generateFlashBtn')?.addEventListener('click', () => {
    showToast('Generating flashcards from document…', 'info');
  });

  // Deck tabs
  document.querySelectorAll('.deck-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.deck-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.currentFlashcard = 0;
      state.flashcardFlipped = false;
      loadFlashcard();
    });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (state.currentPage !== 'flashcards') return;
    if (e.key === ' ') { e.preventDefault(); flipCard(); }
    if (e.key === 'ArrowRight') nextCard(true);
    if (e.key === 'ArrowLeft') nextCard(false);
  });

  loadFlashcard();
}

function flipCard() {
  const card = document.getElementById('flashcard');
  state.flashcardFlipped = !state.flashcardFlipped;
  card.classList.toggle('flipped', state.flashcardFlipped);

  const flipBtn = document.getElementById('fcFlip');
  const correctBtn = document.getElementById('fcCorrect');
  const wrongBtn = document.getElementById('fcWrong');

  if (state.flashcardFlipped) {
    flipBtn.style.display = 'none';
    correctBtn.style.display = 'flex';
    wrongBtn.style.display = 'flex';
  } else {
    flipBtn.style.display = 'flex';
    correctBtn.style.display = 'none';
    wrongBtn.style.display = 'none';
  }
}

function nextCard(correct) {
  if (correct) state.flashcardStats.correct++;
  else state.flashcardStats.wrong++;

  state.currentFlashcard = (state.currentFlashcard + 1) % SAMPLE_FLASHCARDS.length;
  state.flashcardFlipped = false;

  const card = document.getElementById('flashcard');
  card.classList.remove('flipped');
  card.style.opacity = '0';
  card.style.transform = 'translateX(30px)';

  setTimeout(() => {
    loadFlashcard();
    card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    card.style.opacity = '1';
    card.style.transform = 'translateX(0)';
    setTimeout(() => card.style.transition = '', 300);
  }, 150);

  document.getElementById('fcFlip').style.display = 'flex';
  document.getElementById('fcCorrect').style.display = 'none';
  document.getElementById('fcWrong').style.display = 'none';
}

function loadFlashcard() {
  const fc = SAMPLE_FLASHCARDS[state.currentFlashcard];
  document.getElementById('cardFront').textContent = fc.front;
  document.getElementById('cardBack').textContent = fc.back;

  const total = SAMPLE_FLASHCARDS.length;
  const current = state.currentFlashcard + 1;
  document.getElementById('cardProgress').textContent = `Card ${current} of ${total}`;
  document.getElementById('fcProgFill').style.width = `${(current / total) * 100}%`;
}

/* ══════════════════════════════════════
   LIBRARY
══════════════════════════════════════ */
function initLibrary() {
  renderLibraryItems(LIBRARY_ITEMS);

  document.getElementById('librarySearch')?.addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    const filtered = LIBRARY_ITEMS.filter(item =>
      item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)
    );
    renderLibraryItems(filtered);
  });

  document.getElementById('newFolderBtn')?.addEventListener('click', () => {
    const name = prompt('Folder name:');
    if (name?.trim()) showToast(`Folder "${name}" created!`, 'success');
  });

  document.getElementById('addFolderCard')?.addEventListener('click', () => {
    const name = prompt('Folder name:');
    if (name?.trim()) showToast(`Folder "${name}" created!`, 'success');
  });
}

function renderLibraryItems(items) {
  const list = document.getElementById('libraryList');
  list.innerHTML = items.map(item => `
    <div class="library-item">
      <div class="li-icon">${item.icon}</div>
      <div class="li-body">
        <div class="li-title">${item.title}</div>
        <div class="li-meta">${item.meta} · ${item.date}</div>
      </div>
      <div class="li-badge">${item.badge}</div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════
   SEARCH
══════════════════════════════════════ */
function initSearch() {
  const searchBtn = document.getElementById('searchBtn');
  const overlay = document.getElementById('searchOverlay');
  const closeSearch = document.getElementById('closeSearch');
  const globalSearch = document.getElementById('globalSearch');

  searchBtn?.addEventListener('click', () => {
    overlay.style.display = 'flex';
    setTimeout(() => globalSearch?.focus(), 50);
  });

  closeSearch?.addEventListener('click', () => overlay.style.display = 'none');
  overlay?.addEventListener('click', e => {
    if (e.target === overlay) overlay.style.display = 'none';
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') overlay.style.display = 'none';
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      overlay.style.display = 'flex';
      setTimeout(() => globalSearch?.focus(), 50);
    }
  });

  globalSearch?.addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    const results = document.getElementById('searchResults');
    if (!q) { results.style.display = 'block'; return; }

    const allItems = [...SAMPLE_DOCS.map(d => ({ icon: '📄', label: d.title })), ...LIBRARY_ITEMS.map(l => ({ icon: l.icon, label: l.title }))];
    const matched = allItems.filter(i => i.label.toLowerCase().includes(q));

    if (matched.length === 0) {
      results.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-3);font-size:0.85rem">No results for "${q}"</div>`;
    } else {
      results.innerHTML = matched.slice(0, 8).map(i => `<div class="search-item">${i.icon} ${i.label}</div>`).join('');
    }
  });
}

/* ══════════════════════════════════════
   MOBILE NAV
══════════════════════════════════════ */
function initMobile() {
  const menuBtn = document.getElementById('menuBtn');
  const overlay = document.getElementById('sidebarOverlay');

  menuBtn?.addEventListener('click', toggleMobileSidebar);
  overlay?.addEventListener('click', closeMobileSidebar);
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sidebar.classList.toggle('open');
  overlay.classList.toggle('active');
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sidebar.classList.remove('open');
  overlay.classList.remove('active');
}

/* ══════════════════════════════════════
   TOAST
══════════════════════════════════════ */
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

window.showToast = showToast;
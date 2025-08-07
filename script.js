document.addEventListener('DOMContentLoaded', () => {
    // Seleksi elemen DOM
    const apiKeyModal = document.getElementById('api-key-modal');
    const apiKeyForm = document.getElementById('api-key-form');
    const apiUrlInput = document.getElementById('api-url-input');
    const apiKeyInput = document.getElementById('api-key-input');
    const chatContainer = document.getElementById('chat-container');
    const messageList = document.getElementById('message-list');
    const chatForm = document.getElementById('chat-form');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const uploadButton = document.getElementById('upload-button');
    const fileInput = document.getElementById('file-input');
    const logoutButton = document.getElementById('logout-button'); // Tombol logout baru

    let apiUrl = localStorage.getItem('geenius_api_url');
    let apiKey = localStorage.getItem('geenius_api_key');

    // Fungsi untuk menampilkan pesan di chat
    const addMessage = (sender, text) => {
        const bubble = document.createElement('div');
        bubble.classList.add('message-bubble', `${sender}-message`);
        bubble.innerText = text;
        messageList.appendChild(bubble);
        messageList.scrollTop = messageList.scrollHeight;
        return bubble;
    };

    // Fungsi untuk menampilkan indikator "mengetik"
    const showTypingIndicator = () => {
        const bubble = document.createElement('div');
        bubble.classList.add('message-bubble', 'bot-message', 'typing');
        bubble.innerHTML = '<span></span><span></span><span></span>';
        messageList.appendChild(bubble);
        messageList.scrollTop = messageList.scrollHeight;
        return bubble;
    };

    // Fungsi untuk mengirim pesan ke API
    const sendMessageToApi = async (userMessage) => {
        if (!apiUrl || !apiKey) {
            addMessage('bot', 'URL API atau Kunci API belum dikonfigurasi. Silakan refresh halaman.');
            return;
        }
        let cleanApiUrl = apiUrl.replace(/\/v1\/chat\/?$/, '');
        const fullApiUrl = `${cleanApiUrl}/v1/chat`;
        const typingIndicator = showTypingIndicator();
        sendButton.disabled = true;
        messageInput.disabled = true;

        try {
            const response = await fetch(fullApiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
                body: JSON.stringify({ prompt: userMessage })
            });
            messageList.removeChild(typingIndicator);
            if (!response.ok) {
                if (response.status === 404) throw new Error(`Not Found. Pastikan URL API benar.`);
                const errorData = await response.json();
                throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            addMessage('bot', data.response);
        } catch (error) {
            console.error('Error:', error);
            addMessage('bot', `Maaf, terjadi kesalahan: ${error.message}`);
        } finally {
            sendButton.disabled = false;
            messageInput.disabled = false;
            messageInput.focus();
        }
    };

    // Fungsi untuk upload file
    const uploadFile = async (file) => {
        if (!apiUrl || !apiKey) {
            addMessage('system', 'Konfigurasi API tidak ditemukan. Gagal mengunggah.');
            return;
        }
        const uploadUrl = `${apiUrl}/v1/upload-document`;
        const formData = new FormData();
        formData.append('file', file);
        const uploadNotification = addMessage('system', `Mengunggah ${file.name}...`);

        try {
            const response = await fetch(uploadUrl, {
                method: 'POST',
                headers: { 'X-API-Key': apiKey },
                body: formData
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.detail || 'Gagal mengunggah file.');
            uploadNotification.innerText = `Sukses! File '${file.name}' telah diunggah dan diindeks.`;
        } catch (error) {
            console.error('Upload Error:', error);
            uploadNotification.innerText = `Gagal mengunggah ${file.name}: ${error.message}`;
            uploadNotification.style.backgroundColor = '#a63232';
        }
    };

    // Fungsi untuk mengecek info user dan menampilkan tombol upload jika admin
    const checkUserInfo = async () => {
        if (!apiUrl || !apiKey) return;
        try {
            const response = await fetch(`${apiUrl}/v1/user/me`, {
                headers: { 'X-API-Key': apiKey }
            });
            if (!response.ok) throw new Error('Gagal memverifikasi user.');
            const userInfo = await response.json();
            if (userInfo.is_admin) {
                uploadButton.classList.remove('hidden');
            } else {
                uploadButton.classList.add('hidden');
            }
        } catch (error) {
            console.error("Error fetching user info:", error);
            uploadButton.classList.add('hidden');
        }
    };

    // --- EVENT LISTENERS ---
    
    // Event listener untuk tombol logout
    logoutButton.addEventListener('click', () => {
        if (confirm('Apakah Anda yakin ingin keluar dan mengganti kredensial?')) {
            localStorage.removeItem('geenius_api_url');
            localStorage.removeItem('geenius_api_key');
            location.reload(); // Muat ulang halaman untuk menampilkan modal
        }
    });

    uploadButton.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) uploadFile(file);
        e.target.value = null;
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const userMessage = messageInput.value.trim();
        if (userMessage) {
            addMessage('user', userMessage);
            sendMessageToApi(userMessage);
            messageInput.value = '';
        }
    });

    apiKeyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const url = apiUrlInput.value.trim();
        const key = apiKeyInput.value.trim();
        const cleanedUrl = url.endsWith('/') ? url.slice(0, -1) : url;
        if (cleanedUrl && key) {
            apiUrl = cleanedUrl;
            apiKey = key;
            localStorage.setItem('geenius_api_url', cleanedUrl);
            localStorage.setItem('geenius_api_key', key);
            apiKeyModal.classList.add('hidden');
            chatContainer.classList.remove('hidden');
            addMessage('bot', 'Terima kasih! Konfigurasi API telah disimpan. Ada yang bisa saya bantu?');
            checkUserInfo();
        }
    });

    // --- LOGIKA INISIALISASI HALAMAN ---
    if (apiKey && apiUrl) {
        apiKeyModal.classList.add('hidden');
        chatContainer.classList.remove('hidden');
        addMessage('bot', 'Halo! Saya Geenius, asisten cerdas Anda. Ada yang bisa saya bantu?');
        checkUserInfo();
    } else {
        apiKeyModal.classList.remove('hidden');
        chatContainer.classList.add('hidden');
        uploadButton.classList.add('hidden');
        if (apiUrl) apiUrlInput.value = apiUrl;
        if (apiKey) apiKeyInput.value = apiKey;
    }
});
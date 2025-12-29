// ページ読み込み時に投稿を取得
document.addEventListener('DOMContentLoaded', () => {
    loadPosts();
    
    // フォーム送信イベント
    document.getElementById('postForm').addEventListener('submit', handleSubmit);
    
    // 文字数カウント
    const messageInput = document.getElementById('message');
    const charCount = document.getElementById('charCount');
    
    messageInput.addEventListener('input', () => {
        charCount.textContent = messageInput.value.length;
    });
});

// 投稿を取得して表示
async function loadPosts() {
    const container = document.getElementById('postsContainer');
    const postCount = document.getElementById('postCount');
    
    // ローディング状態を表示
    container.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <p>読み込み中...</p>
        </div>
    `;
    
    try {
        const response = await fetch('/api/posts');
        if (!response.ok) {
            throw new Error('投稿の取得に失敗しました');
        }
        
        const posts = await response.json();
        
        // 投稿数を更新
        if (postCount) {
            postCount.textContent = `(${posts.length})`;
        }
        
        if (posts.length === 0) {
            container.innerHTML = '<p class="empty">まだ投稿がありません。最初の投稿をしてみましょう！</p>';
            return;
        }
        
        // 投稿をアニメーション付きで表示
        container.innerHTML = '<div class="posts-list"></div>';
        const postsList = container.querySelector('.posts-list');
        
        posts.forEach((post, index) => {
            const postElement = document.createElement('div');
            postElement.className = 'post';
            postElement.style.animationDelay = `${index * 0.1}s`;
            postElement.innerHTML = createPostElement(post);
            postsList.appendChild(postElement);
        });
    } catch (error) {
        container.innerHTML = `<div class="error">エラー: ${error.message}</div>`;
        console.error('Error loading posts:', error);
    }
}

// 投稿要素を作成
function createPostElement(post) {
    const date = new Date(post.created_at);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    let formattedDate;
    if (diffMins < 1) {
        formattedDate = 'たった今';
    } else if (diffMins < 60) {
        formattedDate = `${diffMins}分前`;
    } else if (diffHours < 24) {
        formattedDate = `${diffHours}時間前`;
    } else if (diffDays < 7) {
        formattedDate = `${diffDays}日前`;
    } else {
        formattedDate = date.toLocaleString('ja-JP', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    return `
        <div class="post-header">
            <span class="post-name">${escapeHtml(post.name)}</span>
            <span class="post-date">${formattedDate}</span>
        </div>
        <div class="post-message">${escapeHtml(post.message)}</div>
    `;
}

// HTMLエスケープ
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// フォーム送信処理
async function handleSubmit(e) {
    e.preventDefault();
    
    const nameInput = document.getElementById('name');
    const messageInput = document.getElementById('message');
    const form = document.getElementById('postForm');
    const submitBtn = form.querySelector('.submit-btn');
    const btnText = submitBtn.querySelector('.btn-text');
    
    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    
    if (!name || !message) {
        showMessage('名前とメッセージを入力してください', 'error');
        return;
    }
    
    // ボタンを無効化
    submitBtn.disabled = true;
    btnText.textContent = '投稿中...';
    
    try {
        const response = await fetch('/api/posts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, message }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '投稿に失敗しました');
        }
        
        // 成功メッセージを表示
        showMessage('投稿が完了しました！', 'success');
        
        // フォームをリセット
        form.reset();
        document.getElementById('charCount').textContent = '0';
        
        // 投稿一覧を再読み込み
        await loadPosts();
        
        // 投稿セクションにスクロール
        document.querySelector('.posts').scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    } catch (error) {
        showMessage(`エラー: ${error.message}`, 'error');
        console.error('Error posting:', error);
    } finally {
        // ボタンを再有効化
        submitBtn.disabled = false;
        btnText.textContent = '投稿する';
    }
}

// メッセージを表示
function showMessage(message, type) {
    const container = document.getElementById('postsContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    messageDiv.textContent = message;
    
    // 既存のメッセージを削除
    const existingMessages = container.querySelectorAll('.error, .success');
    existingMessages.forEach(msg => msg.remove());
    
    // 新しいメッセージを追加
    if (container.querySelector('.posts-list')) {
        container.querySelector('.posts-list').insertBefore(messageDiv, container.querySelector('.posts-list').firstChild);
    } else {
        container.insertBefore(messageDiv, container.firstChild);
    }
    
    // 4秒後に削除
    setTimeout(() => {
        messageDiv.style.animation = 'slideInDown 0.3s ease reverse';
        setTimeout(() => {
            messageDiv.remove();
        }, 300);
    }, 4000);
}


const API = "http://localhost:5000/api";

// ─── TOAST ────────────────────────────────────────────────────────────────────
function showToast(msg, type = "") {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = "show " + type;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.className = ""; }, 3000);
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
function renderNav() {
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");
  const nav = document.getElementById("nav");
  if (!nav) return;

  if (token) {
    nav.innerHTML = `
      <a href="index.html">📝 Blog Platform</a>
      <div class="nav-links">
        <span id="nav-username">👤 ${username || "User"}</span>
        <a href="create-post.html">+ New Post</a>
        <button onclick="logout()">Logout</button>
      </div>`;
  } else {
    nav.innerHTML = `
      <a href="index.html">📝 Blog Platform</a>
      <div class="nav-links">
        <a href="login.html">Login</a>
        <a href="register.html">Register</a>
      </div>`;
  }
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
async function register() {
  const username = document.getElementById("username").value.trim();
  const email    = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!username || !email || !password) {
    return showToast("All fields are required", "error");
  }

  try {
    const res  = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();

    if (res.ok) {
      showToast(data.message, "success");
      setTimeout(() => window.location = "login.html", 1200);
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

async function login() {
  const email    = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    return showToast("All fields are required", "error");
  }

  try {
    const res  = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("username", data.username);
      showToast("Login successful!", "success");
      setTimeout(() => window.location = "index.html", 1000);
    } else {
      showToast(data.message || "Login failed", "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  window.location = "login.html";
}

// ─── POSTS ────────────────────────────────────────────────────────────────────
async function loadPosts() {
  const container = document.getElementById("posts");
  if (!container) return;

  container.innerHTML = "<p style='text-align:center;color:#aaa'>Loading posts…</p>";

  try {
    const res   = await fetch(`${API}/posts`);
    const posts = await res.json();

    if (!posts.length) {
      container.innerHTML = `<p id="posts-empty">No posts yet. Be the first to <a href="create-post.html">write one</a>!</p>`;
      return;
    }

    container.innerHTML = "";
    const currentUsername = localStorage.getItem("username");

    posts.forEach(post => {
      const isAuthor = currentUsername && post.author?.username === currentUsername;
      const dateStr  = new Date(post.createdAt).toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
      });

      const div = document.createElement("div");
      div.className = "post";
      div.id = `post-${post._id}`;
      div.innerHTML = `
        <h2>${escHtml(post.title)}</h2>
        <div class="post-meta">By <b>${escHtml(post.author?.username || "Unknown")}</b> · ${dateStr}</div>
        <div class="post-content">${escHtml(post.content)}</div>

        <div class="post-actions">
          ${isAuthor ? `
            <button class="btn btn-warning btn-sm" onclick="toggleEdit('${post._id}')">✏️ Edit</button>
            <button class="btn btn-danger  btn-sm" onclick="deletePost('${post._id}')">🗑 Delete</button>
          ` : ""}
        </div>

        <!-- Edit form (hidden by default) -->
        <div class="edit-form" id="edit-${post._id}">
          <label>Title</label>
          <input id="edit-title-${post._id}" value="${escHtml(post.title)}">
          <label>Content</label>
          <textarea id="edit-content-${post._id}" rows="5">${escHtml(post.content)}</textarea>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-success btn-sm" onclick="saveEdit('${post._id}')">Save</button>
            <button class="btn btn-sm" style="background:#eee" onclick="toggleEdit('${post._id}')">Cancel</button>
          </div>
        </div>

        <!-- Comments -->
        <div class="comments-section">
          <h4>💬 Comments</h4>
          <div id="comments-${post._id}"></div>
          <div class="add-comment">
            <textarea id="comment-${post._id}" placeholder="Write a comment…" rows="2"></textarea>
            <button class="btn btn-success btn-sm" onclick="addComment('${post._id}')">Post</button>
          </div>
        </div>
      `;
      container.appendChild(div);
      loadComments(post._id);
    });
  } catch {
    container.innerHTML = "<p style='color:red;text-align:center'>Failed to load posts.</p>";
  }
}

async function createPost() {
  const title   = document.getElementById("title").value.trim();
  const content = document.getElementById("content").value.trim();
  const token   = localStorage.getItem("token");

  if (!token)         return showToast("Please login first", "error");
  if (!title)         return showToast("Title is required", "error");
  if (!content)       return showToast("Content is required", "error");

  try {
    const res  = await fetch(`${API}/posts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ title, content })
    });
    const data = await res.json();

    if (res.ok) {
      showToast("Post published!", "success");
      setTimeout(() => window.location = "index.html", 1000);
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

function toggleEdit(postId) {
  const form = document.getElementById(`edit-${postId}`);
  form.classList.toggle("active");
}

async function saveEdit(postId) {
  const title   = document.getElementById(`edit-title-${postId}`).value.trim();
  const content = document.getElementById(`edit-content-${postId}`).value.trim();
  const token   = localStorage.getItem("token");

  if (!title || !content) return showToast("Title and content required", "error");

  try {
    const res  = await fetch(`${API}/posts/${postId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ title, content })
    });
    const data = await res.json();

    if (res.ok) {
      showToast("Post updated!", "success");
      loadPosts();
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

async function deletePost(postId) {
  if (!confirm("Delete this post and all its comments?")) return;

  const token = localStorage.getItem("token");

  try {
    const res  = await fetch(`${API}/posts/${postId}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();

    if (res.ok) {
      showToast("Post deleted", "success");
      loadPosts();
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

// ─── COMMENTS ─────────────────────────────────────────────────────────────────
async function loadComments(postId) {
  const container = document.getElementById(`comments-${postId}`);
  if (!container) return;

  try {
    const res      = await fetch(`${API}/comments/${postId}`);
    const comments = await res.json();
    const currentUsername = localStorage.getItem("username");

    if (!comments.length) {
      container.innerHTML = "<p style='font-size:0.85rem;color:#bbb'>No comments yet.</p>";
      return;
    }

    container.innerHTML = "";
    comments.forEach(c => {
      const isOwner = currentUsername && c.user?.username === currentUsername;
      const div = document.createElement("div");
      div.className = "comment";
      div.innerHTML = `
        <span><b>${escHtml(c.user?.username || "User")}</b>: ${escHtml(c.text)}</span>
        ${isOwner ? `<button class="btn btn-danger btn-sm" onclick="deleteComment('${c._id}','${postId}')">✕</button>` : ""}
      `;
      container.appendChild(div);
    });
  } catch {
    // silently fail
  }
}

async function addComment(postId) {
  const token = localStorage.getItem("token");
  if (!token) return showToast("Please login to comment", "error");

  const text = document.getElementById(`comment-${postId}`).value.trim();
  if (!text)  return showToast("Comment cannot be empty", "error");

  try {
    const res  = await fetch(`${API}/comments/${postId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ text })
    });
    const data = await res.json();

    if (res.ok) {
      document.getElementById(`comment-${postId}`).value = "";
      loadComments(postId);
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

async function deleteComment(commentId, postId) {
  const token = localStorage.getItem("token");

  try {
    const res  = await fetch(`${API}/comments/${commentId}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();

    if (res.ok) {
      showToast("Comment deleted", "success");
      loadComments(postId);
    } else {
      showToast(data.message, "error");
    }
  } catch {
    showToast("Network error", "error");
  }
}

// ─── UTILS ────────────────────────────────────────────────────────────────────
function escHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── BOOT ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  renderNav();
  loadPosts();
});

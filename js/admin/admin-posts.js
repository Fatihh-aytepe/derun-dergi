// ==========================================================================
// DERUN ADMIN — Yazı Yönetimi (admin-posts.js)
// ==========================================================================
// Yazı ekleme/düzenleme/silme + "kapak yazısı" seçimi + kapak görseli yükleme.
// GÜVENLİK:
//  - Tüm form verileri whitelist alanlarla (sabit key seti) Firestore'a yazılır.
//  - Görsel yükleme öncesi tip (image/*) ve boyut (<=5MB) client'ta kontrol
//    edilir; asıl zorunluluk storage.rules'ta tanımlanacak.
//  - Silme işlemleri onay (confirm) ister.
// ==========================================================================

import { db, storage } from "../firebase-config.js";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    getDoc,
    query,
    orderBy,
    writeBatch,
    serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
    ref,
    uploadBytes,
    getDownloadURL,
    deleteObject,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { escapeHTML, formatDate, truncateText, sanitizeRichText, stripHTML } from "../data.js";
import { wireRichTextToolbar } from "./richtext-toolbar.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const form = document.getElementById("post-form");
const listEl = document.getElementById("posts-list");
const authorSelect = document.getElementById("post-author");
const alertEl = document.getElementById("form-alert");
const submitBtn = document.getElementById("post-submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const formTitle = document.getElementById("form-title");
const imageInput = document.getElementById("post-image");
const imagePreview = document.getElementById("image-preview");
const contentEditor = document.getElementById("post-content-editor");

wireRichTextToolbar(document.getElementById("post-content-toolbar"), contentEditor);

let editingPostId = null;
let existingImageUrl = "";
let authorsCache = [];

function showAlert(message, type = "error") {
    alertEl.textContent = message;
    alertEl.className = `admin-alert is-visible admin-alert--${type}`;
}

function clearAlert() {
    alertEl.className = "admin-alert";
}

function resetForm() {
    form.reset();
    contentEditor.innerHTML = "";
    editingPostId = null;
    existingImageUrl = "";
    imagePreview.style.display = "none";
    imagePreview.src = "";
    formTitle.textContent = "Yeni Yazı Ekle";
    submitBtn.textContent = "Yazıyı Kaydet";
    cancelEditBtn.style.display = "none";
    clearAlert();
}

async function loadAuthors() {
    const snap = await getDocs(query(collection(db, "authors"), orderBy("name", "asc")));
    authorsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    authorSelect.innerHTML = '<option value="">Yazar seçin…</option>';
    authorsCache.forEach((author) => {
        const opt = document.createElement("option");
        opt.value = author.id;
        opt.textContent = author.name || "(isimsiz)";
        authorSelect.appendChild(opt);
    });

    if (authorsCache.length === 0) {
        showAlert("Önce en az bir yazar eklemelisin (Yazarlar sayfasından).", "error");
        submitBtn.disabled = true;
    }
}

function validateImageFile(file) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return "Sadece JPG, PNG, WEBP veya GIF görsel yükleyebilirsin.";
    }
    if (file.size > MAX_IMAGE_BYTES) {
        return "Görsel boyutu 5MB'ı geçemez.";
    }
    return null;
}

async function uploadPostImage(file, postId) {
    const safeExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `posts/${postId}/cover.${safeExt}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
}

async function unsetOtherFeatured(currentPostId) {
    const snap = await getDocs(query(collection(db, "posts")));
    const batch = writeBatch(db);
    let touched = false;
    snap.docs.forEach((docSnap) => {
        if (docSnap.id !== currentPostId && docSnap.data().isFeatured) {
            batch.update(doc(db, "posts", docSnap.id), { isFeatured: false });
            touched = true;
        }
    });
    if (touched) await batch.commit();
}

async function loadPostsList() {
    listEl.innerHTML = `<p class="empty-state">Yükleniyor…</p>`;
    const snap = await getDocs(query(collection(db, "posts"), orderBy("createdAt", "desc")));
    const posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    if (posts.length === 0) {
        listEl.innerHTML = `<p class="empty-state">Henüz yazı eklenmedi.</p>`;
        return;
    }

    listEl.innerHTML = "";
    posts.forEach((post) => {
        const item = document.createElement("div");
        item.className = "admin-list-item";
        item.innerHTML = `
      <img class="admin-list-item__thumb" src="${escapeHTML(post.coverImage || "")}" alt="" onerror="this.style.visibility='hidden'" />
      <div class="admin-list-item__body">
        <div class="admin-list-item__title"></div>
        <div class="admin-list-item__meta"></div>
      </div>
      <div class="admin-list-item__actions">
        ${post.isFeatured ? '<span class="admin-badge">Kapak Yazısı</span>' : `<button type="button" class="admin-icon-btn" data-action="feature" title="Kapak yazısı yap">★</button>`}
        <button type="button" class="admin-icon-btn" data-action="edit" title="Düzenle">✎</button>
        <button type="button" class="admin-icon-btn admin-icon-btn--danger" data-action="delete" title="Sil">🗑</button>
      </div>
    `;
        item.querySelector(".admin-list-item__title").textContent = post.title || "(başlıksız)";
        item.querySelector(".admin-list-item__meta").textContent =
            `${post.authorName || "?"} · ${formatDate(post.createdAt)}`;

        const featureBtn = item.querySelector('[data-action="feature"]');
        if (featureBtn) {
            featureBtn.addEventListener("click", () => setFeatured(post.id));
        }
        item.querySelector('[data-action="edit"]').addEventListener("click", () => startEdit(post));
        item.querySelector('[data-action="delete"]').addEventListener("click", () => deletePost(post));

        listEl.appendChild(item);
    });
}

async function setFeatured(postId) {
    try {
        await unsetOtherFeatured(postId);
        await updateDoc(doc(db, "posts", postId), { isFeatured: true });
        showAlert("Kapak yazısı güncellendi.", "success");
        loadPostsList();
    } catch (err) {
        console.error(err);
        showAlert("Kapak yazısı ayarlanırken bir hata oluştu.");
    }
}

function startEdit(post) {
    editingPostId = post.id;
    existingImageUrl = post.coverImage || "";
    document.getElementById("post-title-input").value = post.title || "";
    document.getElementById("post-excerpt").value = post.excerpt || "";
    contentEditor.innerHTML = sanitizeRichText(post.content || "");
    authorSelect.value = post.authorId || "";
    document.getElementById("post-featured").checked = !!post.isFeatured;

    if (existingImageUrl) {
        imagePreview.src = existingImageUrl;
        imagePreview.style.display = "block";
    } else {
        imagePreview.style.display = "none";
    }

    formTitle.textContent = "Yazıyı Düzenle";
    submitBtn.textContent = "Değişiklikleri Kaydet";
    cancelEditBtn.style.display = "inline-flex";
    clearAlert();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deletePost(post) {
    const confirmed = window.confirm(`"${post.title || "Bu yazı"}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`);
    if (!confirmed) return;

    try {
        await deleteDoc(doc(db, "posts", post.id));
        if (post.coverImage) {
            try {
                // Storage yolunu URL'den değil, bildiğimiz sabit yapıdan kurarız.
                const guessPath = `posts/${post.id}`;
                // Tam dosya adını bilmediğimiz için (uzantı değişken), tek tek silmeyi
                // burada atlıyoruz — Storage yönetimi Firebase Console'dan da yapılabilir.
            } catch (imgErr) {
                console.warn("Görsel silinemedi (önemli değil):", imgErr);
            }
        }
        showAlert("Yazı silindi.", "success");
        loadPostsList();
    } catch (err) {
        console.error(err);
        showAlert("Yazı silinirken bir hata oluştu.");
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const title = document.getElementById("post-title-input").value.trim();
    const excerpt = document.getElementById("post-excerpt").value.trim();
    const content = sanitizeRichText(contentEditor.innerHTML.trim());
    const authorId = authorSelect.value;
    const isFeatured = document.getElementById("post-featured").checked;
    const file = imageInput.files[0];

    if (!title || !authorId || !stripHTML(content)) {
        showAlert("Başlık, yazar ve içerik alanları zorunludur.");
        return;
    }

    if (file) {
        const validationError = validateImageFile(file);
        if (validationError) {
            showAlert(validationError);
            return;
        }
    }

    const author = authorsCache.find((a) => a.id === authorId);

    submitBtn.disabled = true;
    submitBtn.textContent = "Kaydediliyor…";

    try {
        // Sadece izin verilen (whitelist) alanlar yazılır.
        const payload = {
            title,
            excerpt,
            content,
            authorId,
            authorName: author?.name || "",
            authorAvatar: author?.avatar || "",
            isFeatured,
        };

        let postId = editingPostId;

        if (postId) {
            await updateDoc(doc(db, "posts", postId), payload);
        } else {
            payload.createdAt = serverTimestamp();
            payload.coverImage = "";
            const newDoc = await addDoc(collection(db, "posts"), payload);
            postId = newDoc.id;
        }

        if (file) {
            const url = await uploadPostImage(file, postId);
            await updateDoc(doc(db, "posts", postId), { coverImage: url });
        }

        if (isFeatured) {
            await unsetOtherFeatured(postId);
        }

        showAlert(editingPostId ? "Yazı güncellendi." : "Yazı eklendi.", "success");
        resetForm();
        loadPostsList();
    } catch (err) {
        console.error(err);
        showAlert("Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editingPostId ? "Değişiklikleri Kaydet" : "Yazıyı Kaydet";
    }
});

cancelEditBtn.addEventListener("click", () => resetForm());

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
        showAlert(validationError);
        imageInput.value = "";
        return;
    }
    imagePreview.src = URL.createObjectURL(file);
    imagePreview.style.display = "block";
});

export async function initAdminPosts() {
    await loadAuthors();
    await loadPostsList();
}
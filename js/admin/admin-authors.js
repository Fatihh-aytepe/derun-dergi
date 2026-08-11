// ==========================================================================
// DERUN ADMIN — Yazar Yönetimi (admin-authors.js)
// ==========================================================================
// Yazar ekleme/düzenleme/silme + avatar (profil fotoğrafı) yükleme.
// GÜVENLİK: whitelist alanlar, görsel tip/boyut kontrolü, silme onayı,
// bir yazar silinmeden önce ona ait yazı olup olmadığı kontrol edilir
// (sahipsiz/"orphan" yazı kalmasın diye kullanıcı bilgilendirilir).
// ==========================================================================

import { db, storage } from "../firebase-config.js";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    query,
    where,
    orderBy,
    limit,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { escapeHTML } from "../data.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const form = document.getElementById("author-form");
const listEl = document.getElementById("authors-list");
const alertEl = document.getElementById("form-alert");
const submitBtn = document.getElementById("author-submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const formTitle = document.getElementById("form-title");
const imageInput = document.getElementById("author-avatar");
const imagePreview = document.getElementById("image-preview");

let editingAuthorId = null;

function showAlert(message, type = "error") {
    alertEl.textContent = message;
    alertEl.className = `admin-alert is-visible admin-alert--${type}`;
}

function clearAlert() {
    alertEl.className = "admin-alert";
}

function resetForm() {
    form.reset();
    editingAuthorId = null;
    imagePreview.style.display = "none";
    imagePreview.src = "";
    formTitle.textContent = "Yeni Yazar Ekle";
    submitBtn.textContent = "Yazarı Kaydet";
    cancelEditBtn.style.display = "none";
    clearAlert();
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

async function uploadAvatar(file, authorId) {
    const safeExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const storageRef = ref(storage, `authors/${authorId}/avatar.${safeExt}`);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
}

async function loadAuthorsList() {
    listEl.innerHTML = `<p class="empty-state">Yükleniyor…</p>`;
    const snap = await getDocs(query(collection(db, "authors"), orderBy("name", "asc")));
    const authors = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    if (authors.length === 0) {
        listEl.innerHTML = `<p class="empty-state">Henüz yazar eklenmedi.</p>`;
        return;
    }

    listEl.innerHTML = "";
    authors.forEach((author) => {
        const item = document.createElement("div");
        item.className = "admin-list-item";
        item.innerHTML = `
      <img class="admin-list-item__thumb" style="border-radius:999px;" src="${escapeHTML(author.avatar || "")}" alt="" onerror="this.style.visibility='hidden'" />
      <div class="admin-list-item__body">
        <div class="admin-list-item__title"></div>
        <div class="admin-list-item__meta"></div>
      </div>
      <div class="admin-list-item__actions">
        <button type="button" class="admin-icon-btn" data-action="edit" title="Düzenle">✎</button>
        <button type="button" class="admin-icon-btn admin-icon-btn--danger" data-action="delete" title="Sil">🗑</button>
      </div>
    `;
        item.querySelector(".admin-list-item__title").textContent = author.name || "(isimsiz)";
        item.querySelector(".admin-list-item__meta").textContent = author.role || "";

        item.querySelector('[data-action="edit"]').addEventListener("click", () => startEdit(author));
        item.querySelector('[data-action="delete"]').addEventListener("click", () => deleteAuthor(author));

        listEl.appendChild(item);
    });
}

function startEdit(author) {
    editingAuthorId = author.id;
    document.getElementById("author-name").value = author.name || "";
    document.getElementById("author-role").value = author.role || "";
    document.getElementById("author-bio").value = author.bio || "";

    if (author.avatar) {
        imagePreview.src = author.avatar;
        imagePreview.style.display = "block";
    } else {
        imagePreview.style.display = "none";
    }

    formTitle.textContent = "Yazarı Düzenle";
    submitBtn.textContent = "Değişiklikleri Kaydet";
    cancelEditBtn.style.display = "inline-flex";
    clearAlert();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteAuthor(author) {
    // Yazara ait yazı var mı kontrol et — varsa uyar, yine de silmeye izin ver
    // ama kullanıcıyı bilgilendir (sahipsiz yazı kalabileceğini bilsin).
    const postsSnap = await getDocs(query(collection(db, "posts"), where("authorId", "==", author.id), limit(1)));
    const hasPosts = !postsSnap.empty;

    const warningText = hasPosts
        ? `"${author.name}" adlı yazarın en az bir yazısı var. Yazarı silersen bu yazılar sitede kalır ama yazar bilgisi eksik görünebilir. Yine de silmek istiyor musun?`
        : `"${author.name}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`;

    const confirmed = window.confirm(warningText);
    if (!confirmed) return;

    try {
        await deleteDoc(doc(db, "authors", author.id));
        showAlert("Yazar silindi.", "success");
        loadAuthorsList();
    } catch (err) {
        console.error(err);
        showAlert("Yazar silinirken bir hata oluştu.");
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const name = document.getElementById("author-name").value.trim();
    const role = document.getElementById("author-role").value.trim();
    const bio = document.getElementById("author-bio").value.trim();
    const file = imageInput.files[0];

    if (!name) {
        showAlert("Yazar adı zorunludur.");
        return;
    }

    if (file) {
        const validationError = validateImageFile(file);
        if (validationError) {
            showAlert(validationError);
            return;
        }
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Kaydediliyor…";

    try {
        const payload = { name, role, bio };
        let authorId = editingAuthorId;

        if (authorId) {
            await updateDoc(doc(db, "authors", authorId), payload);
        } else {
            payload.avatar = "";
            const newDoc = await addDoc(collection(db, "authors"), payload);
            authorId = newDoc.id;
        }

        if (file) {
            const url = await uploadAvatar(file, authorId);
            await updateDoc(doc(db, "authors", authorId), { avatar: url });
        }

        showAlert(editingAuthorId ? "Yazar güncellendi." : "Yazar eklendi.", "success");
        resetForm();
        loadAuthorsList();
    } catch (err) {
        console.error(err);
        showAlert("Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editingAuthorId ? "Değişiklikleri Kaydet" : "Yazarı Kaydet";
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

export async function initAdminAuthors() {
    await loadAuthorsList();
}

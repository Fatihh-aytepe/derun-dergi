// ==========================================================================
// DERUN ADMIN — Dergi Arşivi Yönetimi (admin-issues.js)
// ==========================================================================
// Dergi sayısı ekleme/düzenleme/silme: kapak görseli yükleme + fliphtml5
// (veya benzeri) online dergi linki. GÜVENLİK: link mutlaka http(s) ile
// başlamalı (javascript: gibi zararlı URL şemaları reddedilir), görsel
// tip/boyut kontrolü, silme onayı.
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
    orderBy,
    serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { escapeHTML, formatDate } from "../data.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const form = document.getElementById("issue-form");
const listEl = document.getElementById("issues-list");
const alertEl = document.getElementById("form-alert");
const submitBtn = document.getElementById("issue-submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const formTitle = document.getElementById("form-title");
const imageInput = document.getElementById("issue-cover");
const imagePreview = document.getElementById("image-preview");

let editingIssueId = null;

function showAlert(message, type = "error") {
    alertEl.textContent = message;
    alertEl.className = `admin-alert is-visible admin-alert--${type}`;
}

function clearAlert() {
    alertEl.className = "admin-alert";
}

function resetForm() {
    form.reset();
    editingIssueId = null;
    imagePreview.style.display = "none";
    imagePreview.src = "";
    formTitle.textContent = "Yeni Sayı Ekle";
    submitBtn.textContent = "Sayıyı Kaydet";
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

/** Sadece http/https ile başlayan linklere izin verilir (javascript: vb. reddedilir) */
function validateUrl(url) {
    if (!/^https?:\/\/.+/i.test(url)) {
        return "Dergi linki http:// veya https:// ile başlamalıdır (örn. fliphtml5.com adresi).";
    }
    return null;
}

async function uploadIssueCover(file, issueId) {
    const safeExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const storageRef = ref(storage, `issues/${issueId}/cover.${safeExt}`);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
}

async function loadIssuesList() {
    listEl.innerHTML = `<p class="empty-state">Yükleniyor…</p>`;
    const snap = await getDocs(query(collection(db, "issues"), orderBy("createdAt", "desc")));
    const issues = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    if (issues.length === 0) {
        listEl.innerHTML = `<p class="empty-state">Henüz dergi sayısı eklenmedi.</p>`;
        return;
    }

    listEl.innerHTML = "";
    issues.forEach((issue) => {
        const item = document.createElement("div");
        item.className = "admin-list-item";
        item.innerHTML = `
      <img class="admin-list-item__thumb" src="${escapeHTML(issue.coverImageUrl || "")}" alt="" onerror="this.style.visibility='hidden'" />
      <div class="admin-list-item__body">
        <div class="admin-list-item__title"></div>
        <div class="admin-list-item__meta"></div>
      </div>
      <div class="admin-list-item__actions">
        <button type="button" class="admin-icon-btn" data-action="edit" title="Düzenle">✎</button>
        <button type="button" class="admin-icon-btn admin-icon-btn--danger" data-action="delete" title="Sil">🗑</button>
      </div>
    `;
        item.querySelector(".admin-list-item__title").textContent = issue.issueTitle || "(başlıksız)";
        item.querySelector(".admin-list-item__meta").textContent = formatDate(issue.createdAt);

        item.querySelector('[data-action="edit"]').addEventListener("click", () => startEdit(issue));
        item.querySelector('[data-action="delete"]').addEventListener("click", () => deleteIssue(issue));

        listEl.appendChild(item);
    });
}

function startEdit(issue) {
    editingIssueId = issue.id;
    document.getElementById("issue-title-input").value = issue.issueTitle || "";
    document.getElementById("issue-url").value = issue.fliphtmlUrl || "";

    if (issue.coverImageUrl) {
        imagePreview.src = issue.coverImageUrl;
        imagePreview.style.display = "block";
    } else {
        imagePreview.style.display = "none";
    }

    formTitle.textContent = "Sayıyı Düzenle";
    submitBtn.textContent = "Değişiklikleri Kaydet";
    cancelEditBtn.style.display = "inline-flex";
    clearAlert();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteIssue(issue) {
    const confirmed = window.confirm(`"${issue.issueTitle || "Bu sayı"}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`);
    if (!confirmed) return;

    try {
        await deleteDoc(doc(db, "issues", issue.id));
        showAlert("Dergi sayısı silindi.", "success");
        loadIssuesList();
    } catch (err) {
        console.error(err);
        showAlert("Silinirken bir hata oluştu.");
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const issueTitle = document.getElementById("issue-title-input").value.trim();
    const fliphtmlUrl = document.getElementById("issue-url").value.trim();
    const file = imageInput.files[0];

    if (!issueTitle || !fliphtmlUrl) {
        showAlert("Sayı adı ve dergi linki zorunludur.");
        return;
    }

    const urlError = validateUrl(fliphtmlUrl);
    if (urlError) {
        showAlert(urlError);
        return;
    }

    if (!editingIssueId && !file) {
        showAlert("Yeni bir sayı eklerken kapak görseli yüklemelisin.");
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
        const payload = { issueTitle, fliphtmlUrl };
        let issueId = editingIssueId;

        if (issueId) {
            await updateDoc(doc(db, "issues", issueId), payload);
        } else {
            payload.createdAt = serverTimestamp();
            payload.coverImageUrl = "";
            const newDoc = await addDoc(collection(db, "issues"), payload);
            issueId = newDoc.id;
        }

        if (file) {
            const url = await uploadIssueCover(file, issueId);
            await updateDoc(doc(db, "issues", issueId), { coverImageUrl: url });
        }

        showAlert(editingIssueId ? "Sayı güncellendi." : "Sayı eklendi.", "success");
        resetForm();
        loadIssuesList();
    } catch (err) {
        console.error(err);
        showAlert("Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editingIssueId ? "Değişiklikleri Kaydet" : "Sayıyı Kaydet";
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

export async function initAdminIssues() {
    await loadIssuesList();
}
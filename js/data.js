// ==========================================================================
// DERUN — Veri Katmanı (Firestore okuma) + Güvenli Render Yardımcıları
// ==========================================================================
//
// GÜVENLİK KURALI (uygulama genelinde):
// Firestore'dan gelen HİÇBİR metin doğrudan innerHTML'e yazılmaz.
// Bunun yerine escapeHTML() ile kaçışlanır ya da textContent kullanılır.
// Bu dosya, projedeki tüm public sayfaların ortak veri kaynağıdır —
// burada tanımlanmayan bir okuma yolu (ör. dinamik koleksiyon adı,
// kullanıcı girdisinden query kurmak) asla eklenmeyecek.
// ==========================================================================

import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/**
 * Kullanıcı/DB kaynaklı herhangi bir metni HTML'e basmadan önce kaçışlar.
 * XSS'e karşı tek doğruluk kaynağı budur — her render fonksiyonu bunu kullanır.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHTML(value) {
  const str = value === null || value === undefined ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Bir metni belirli karakter uzunluğunda güvenli şekilde kısaltır
 * (kelime ortasından kesmemeye çalışır).
 * @param {string} text
 * @param {number} maxLength
 */
export function truncateText(text, maxLength = 140) {
  if (!text) return "";
  const clean = String(text).trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
}

/** Firestore Timestamp | Date | string -> Türkçe okunur tarih */
export function formatDate(value) {
  if (!value) return "";
  const date = typeof value?.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// --------------------------------------------------------------------
// SITE CONFIG (tek doküman: siteConfig/main)
// --------------------------------------------------------------------
const DEFAULT_SITE_CONFIG = {
  siteTitle: "Derun",
  tagline: "Eskimeyen Fikirlerin Yeni Cümleleri",
  aboutText: "Edebiyat, düşünce ve sanatın buluştuğu bağımsız dijital dergi.",
};

export async function getSiteConfig() {
  try {
    const snap = await getDoc(doc(db, "siteConfig", "main"));
    if (!snap.exists()) return DEFAULT_SITE_CONFIG;
    return { ...DEFAULT_SITE_CONFIG, ...snap.data() };
  } catch (err) {
    console.error("[data.js] getSiteConfig hata:", err);
    return DEFAULT_SITE_CONFIG;
  }
}

// --------------------------------------------------------------------
// POSTS (köşe yazıları)
// --------------------------------------------------------------------

/** Kapak yazısı olarak işaretlenmiş tek yazıyı getirir */
export async function getFeaturedPost() {
  try {
    const q = query(collection(db, "posts"), where("isFeatured", "==", true), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  } catch (err) {
    console.error("[data.js] getFeaturedPost hata:", err);
    return null;
  }
}

/** Ana sayfa carousel'i için son N yazı (varsayılan 20) */
export async function getLatestPosts(count = 20) {
  try {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(count));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[data.js] getLatestPosts hata:", err);
    return [];
  }
}

/** kose-yazilari.html ızgara görünümü için TÜM yazılar */
export async function getAllPosts() {
  try {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[data.js] getAllPosts hata:", err);
    return [];
  }
}

export async function getPostById(postId) {
  if (!postId) return null;
  try {
    const snap = await getDoc(doc(db, "posts", postId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    console.error("[data.js] getPostById hata:", err);
    return null;
  }
}

/** Bir yazarın tüm yazıları, en yeniden eskiye */
export async function getPostsByAuthor(authorId) {
  if (!authorId) return [];
  try {
    const q = query(
      collection(db, "posts"),
      where("authorId", "==", authorId),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[data.js] getPostsByAuthor hata:", err);
    return [];
  }
}

// --------------------------------------------------------------------
// AUTHORS (yazarlar)
// --------------------------------------------------------------------
export async function getAllAuthors() {
  try {
    const q = query(collection(db, "authors"), orderBy("name", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[data.js] getAllAuthors hata:", err);
    return [];
  }
}

export async function getAuthorById(authorId) {
  if (!authorId) return null;
  try {
    const snap = await getDoc(doc(db, "authors", authorId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    console.error("[data.js] getAuthorById hata:", err);
    return null;
  }
}

// --------------------------------------------------------------------
// ISSUES (dergi arşivi)
// --------------------------------------------------------------------
export async function getAllIssues() {
  try {
    const q = query(collection(db, "issues"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[data.js] getAllIssues hata:", err);
    return [];
  }
}

/* ==========================================================================
   js/storage.js — IndexedDB Wrapper for Local-Preview Edit Mode Assets
   ==========================================================================
   Stores large binary assets (portrait image, resume PDF, project thumbnails)
   and draft config/project overrides locally in the browser using IndexedDB.
   Never implies server upload; changes remain strictly in this browser until
   exported and committed to the site repository.
   ========================================================================== */

(function (app) {
  'use strict';

  const DB_NAME = 'neon_noir_portfolio_local_v1';
  const DB_VERSION = 1;
  const STORE_ASSETS = 'assets';
  const STORE_STATE = 'state';

  /**
   * Open (or upgrade) the local IndexedDB database.
   * @returns {Promise<IDBDatabase>}
   */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB is unavailable in this browser.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS);
        }
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB.'));
    });
  }

  /**
   * Read a value by key from a given object store.
   * @param {string} storeName
   * @param {string} key
   * @returns {Promise<*>}
   */
  async function getItem(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }

  /**
   * Persist a value by key in a given object store.
   * @param {string} storeName
   * @param {string} key
   * @param {*} value
   * @returns {Promise<void>}
   */
  async function setItem(storeName, key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }

  /**
   * Clear all local preview overrides and binary assets.
   * @returns {Promise<void>}
   */
  async function clearAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_ASSETS, STORE_STATE], 'readwrite');
      tx.objectStore(STORE_ASSETS).clear();
      tx.objectStore(STORE_STATE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }

  /**
   * Validate and downscale an uploaded image file via Canvas before saving.
   * Accepts PNG, JPEG, WebP, or SVG up to 5 MB.
   * @param {File} file
   * @param {number} [maxDim=960]
   * @returns {Promise<Blob>}
   */
  async function processImageFile(file, maxDim = 960) {
    const MAX_BYTES = 5 * 1024 * 1024;
    const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!ALLOWED.includes(file.type)) {
      throw new Error('Please choose a PNG, JPG, WebP, or SVG image.');
    }
    if (file.size > MAX_BYTES) {
      throw new Error('Image exceeds the 5 MB limit.');
    }
    if (file.type === 'image/svg+xml') {
      return file;
    }

    const bitmapUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image file.'));
        el.src = bitmapUrl;
      });

      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const outputType = file.type === 'image/png' ? 'image/png' : 'image/webp';
      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed.'))),
          outputType,
          0.88
        );
      });
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  }

  /**
   * Validate a resume PDF upload (max 10 MB, application/pdf).
   * @param {File} file
   * @returns {Blob}
   */
  function validatePdfFile(file) {
    const MAX_PDF_BYTES = 10 * 1024 * 1024;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      throw new Error('Resume file must be a PDF document.');
    }
    if (file.size > MAX_PDF_BYTES) {
      throw new Error('PDF exceeds the 10 MB limit.');
    }
    return file;
  }

  app.storage = {
    getAsset: (key) => getItem(STORE_ASSETS, key),
    setAsset: (key, blob) => setItem(STORE_ASSETS, key, blob),
    getState: (key) => getItem(STORE_STATE, key),
    setState: (key, data) => setItem(STORE_STATE, key, data),
    clearAll,
    processImageFile,
    validatePdfFile
  };
})(window.Portfolio = window.Portfolio || {});

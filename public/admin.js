// ============================================
// 图床管理 - 前端交互逻辑
// ============================================

(function () {
  'use strict';

  // --- DOM 元素 ---
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const browseBtn = document.getElementById('browseBtn');
  const galleryGrid = document.getElementById('galleryGrid');
  const emptyState = document.getElementById('emptyState');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const imageCountEl = document.getElementById('imageCount');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const pagination = document.getElementById('pagination');
  const prevPageBtn = document.getElementById('prevPage');
  const nextPageBtn = document.getElementById('nextPage');
  const pageInfo = document.getElementById('pageInfo');
  const uploadProgress = document.getElementById('uploadProgress');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const themeToggle = document.getElementById('themeToggle');
  const toastContainer = document.getElementById('toastContainer');

  // 预览模态框
  const previewModal = document.getElementById('previewModal');
  const modalBackdrop = previewModal.querySelector('.modal-backdrop');
  const modalClose = document.getElementById('modalClose');
  const previewImage = document.getElementById('previewImage');
  const modalFilename = document.getElementById('modalFilename');
  const modalSize = document.getElementById('modalSize');
  const modalTime = document.getElementById('modalTime');
  const modalUrl = document.getElementById('modalUrl');
  const modalMd = document.getElementById('modalMd');
  const modalHtml = document.getElementById('modalHtml');
  const modalDelete = document.getElementById('modalDelete');

  // --- 状态 ---
  let allImages = [];
  let filteredImages = [];
  let currentPage = 1;
  const pageSize = 24;
  let currentPreviewKey = null;
  let currentTheme = localStorage.getItem('theme') || 'light';

  // --- 初始化 ---
  function init() {
    applyTheme(currentTheme);
    loadImages();
    bindEvents();
  }

  // --- 主题 ---
  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }

  function toggleTheme() {
    applyTheme(currentTheme === 'light' ? 'dark' : 'light');
  }

  // --- 事件绑定 ---
  function bindEvents() {
    // 上传区域
    browseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    // 搜索与排序
    searchInput.addEventListener('input', debounce(() => {
      currentPage = 1;
      applyFilters();
      renderGallery();
    }, 300));
    sortSelect.addEventListener('change', () => {
      currentPage = 1;
      applySorting();
      applyFilters();
      renderGallery();
    });

    // 分页
    prevPageBtn.addEventListener('click', () => {
      if (currentPage > 1) { currentPage--; renderGallery(); }
    });
    nextPageBtn.addEventListener('click', () => {
      if (currentPage < getTotalPages()) { currentPage++; renderGallery(); }
    });

    // 主题切换
    themeToggle.addEventListener('click', toggleTheme);

    // 模态框
    modalClose.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);
    previewModal.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
    modalDelete.addEventListener('click', deleteFromModal);

    // 复制按钮
    document.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', handleCopy);
    });

    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault();
        fileInput.click();
      }
    });
  }

  // --- 图片加载 ---
  async function loadImages() {
    showLoading(true);
    try {
      const resp = await fetch('/api/images?limit=200');
      const result = await resp.json();
      if (result.success) {
        allImages = result.images || [];
        applySorting();
        applyFilters();
      } else {
        showToast('加载失败: ' + (result.error || '未知错误'), 'error');
      }
    } catch (err) {
      showToast('网络错误: ' + err.message, 'error');
    } finally {
      showLoading(false);
    }
  }

  // --- 排序 ---
  function applySorting() {
    const sort = sortSelect.value;
    allImages.sort((a, b) => {
      switch (sort) {
        case 'newest': return new Date(b.uploadedAt) - new Date(a.uploadedAt);
        case 'oldest': return new Date(a.uploadedAt) - new Date(b.uploadedAt);
        case 'largest': return (b.size || 0) - (a.size || 0);
        case 'smallest': return (a.size || 0) - (b.size || 0);
        default: return 0;
      }
    });
  }

  // --- 过滤 ---
  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
      filteredImages = [...allImages];
    } else {
      filteredImages = allImages.filter(img =>
        (img.key && img.key.toLowerCase().includes(query)) ||
        (img.url && img.url.toLowerCase().includes(query))
      );
    }
  }

  // --- 渲染画廊 ---
  function renderGallery() {
    // 清除旧卡片
    galleryGrid.querySelectorAll('.image-card').forEach(card => card.remove());

    const total = filteredImages.length;
    imageCountEl.textContent = 共  张图片;

    if (total === 0) {
      emptyState.style.display = 'flex';
      pagination.style.display = 'none';
      return;
    }

    emptyState.style.display = 'none';

    // 分页
    const totalPages = getTotalPages();
    const start = (currentPage - 1) * pageSize;
    const end = Math.min(start + pageSize, total);
    const pageImages = filteredImages.slice(start, end);

    pageImages.forEach(img => {
      const card = createImageCard(img);
      galleryGrid.appendChild(card);
    });

    // 更新分页按钮
    updatePagination(totalPages);
  }

  function createImageCard(img) {
    const card = document.createElement('div');
    card.className = 'image-card';

    const key = img.key || '';
    const imgSrc = key ? /img/ : '';
    const sizeStr = formatSize(img.size);
    const uploadDate = img.uploadedAt ? formatDate(img.uploadedAt) : '';

    card.innerHTML = 
      <div class="card-image">
        <img src="" alt="" loading="lazy"
             onerror="this.parentElement.innerHTML='<div class=\\'placeholder\\'>\\uD83D\\uDCF7</div>'">
        <span class="card-size-badge"></span>
        <div class="card-overlay">
          <button class="btn btn-sm btn-copy overlay-copy" data-url="">复制链接</button>
          <button class="btn btn-sm btn-delete overlay-delete" data-key="">删除</button>
        </div>
      </div>
      <div class="card-footer">
        <span class="card-date"></span>
      </div>
    ;

    // 点击预览
    card.addEventListener('click', (e) => {
      if (e.target.closest('.overlay-delete') || e.target.closest('.overlay-copy')) return;
      openPreview(key, img);
    });

    // 复制按钮
    const copyBtn = card.querySelector('.overlay-copy');
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyToClipboard(copyBtn.dataset.url);
    });

    // 删除按钮
    const deleteBtn = card.querySelector('.overlay-delete');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteImage(key, card);
    });

    return card;
  }

  // --- 分页 ---
  function getTotalPages() {
    return Math.max(1, Math.ceil(filteredImages.length / pageSize));
  }

  function updatePagination(totalPages) {
    if (totalPages <= 1) {
      pagination.style.display = 'none';
      return;
    }
    pagination.style.display = 'flex';
    pageInfo.textContent = 第  /  页;
    prevPageBtn.disabled = currentPage <= 1;
    nextPageBtn.disabled = currentPage >= totalPages;
  }

  // --- 上传处理 ---
  async function handleFiles(files) {
    if (!files.length) return;

    let successCount = 0;
    let failCount = 0;
    const total = files.length;

    // 显示进度
    uploadProgress.style.display = 'block';

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) {
        failCount++;
        continue;
      }

      const progress = ((i + 1) / total) * 100;
      progressBar.style.width = progress + '%';
      progressText.textContent = 正在上传 /;

      try {
        const formData = new FormData();
        formData.append('image', file);

        const resp = await fetch('/api/upload', { method: 'POST', body: formData });
        const result = await resp.json();

        if (result.success) {
          successCount++;
          showToast(上传成功: , 'success');
        } else {
          failCount++;
          showToast(上传失败:  - , 'error');
        }
      } catch (err) {
        failCount++;
        showToast(上传出错:  - , 'error');
      }
    }

    // 上传完成
    setTimeout(() => {
      uploadProgress.style.display = 'none';
      progressBar.style.width = '0%';
      fileInput.value = '';
      loadImages();
    }, 500);
  }

  // --- 预览模态框 ---
  function openPreview(key, img) {
    if (!key) return;
    currentPreviewKey = key;

    const imgSrc = /img/;
    previewImage.src = imgSrc;
    previewImage.alt = key;
    modalFilename.textContent = key;
    modalSize.textContent = formatSize(img?.size);
    modalTime.textContent = img?.uploadedAt ? formatDate(img.uploadedAt) : '-';

    const publicUrl = img?.url || '';
    modalUrl.value = publicUrl;
    modalMd.value = publicUrl ? ![]() : '';
    modalHtml.value = publicUrl ? <img src="" alt=""> : '';

    // 更新复制按钮目标
    previewModal.querySelectorAll('.btn-copy').forEach(btn => {
      const targetId = btn.dataset.target;
      if (targetId) {
        btn.dataset.inputId = targetId;
      }
    });

    previewModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    previewModal.classList.remove('active');
    document.body.style.overflow = '';
    currentPreviewKey = null;
  }

  async function deleteFromModal() {
    if (!currentPreviewKey) return;
    if (!confirm('确定要删除这张图片吗？此操作不可撤销。')) return;

    try {
      const resp = await fetch(/api/images/, {
        method: 'DELETE'
      });
      const result = await resp.json();
      if (result.success) {
        showToast('删除成功', 'success');
        closeModal();
        loadImages();
      } else {
        showToast('删除失败: ' + result.error, 'error');
      }
    } catch (err) {
      showToast('删除出错: ' + err.message, 'error');
    }
  }

  // --- 删除图片 ---
  async function deleteImage(key, cardElement) {
    if (!confirm('确定要删除这张图片吗？')) return;

    try {
      const resp = await fetch(/api/images/, {
        method: 'DELETE'
      });
      const result = await resp.json();
      if (result.success) {
        showToast('删除成功', 'success');
        if (cardElement) {
          cardElement.style.transition = 'all 0.3s ease';
          cardElement.style.opacity = '0';
          cardElement.style.transform = 'scale(0.8)';
          setTimeout(() => cardElement.remove(), 300);
        }
        loadImages();
      } else {
        showToast('删除失败: ' + result.error, 'error');
      }
    } catch (err) {
      showToast('删除出错: ' + err.message, 'error');
    }
  }

  // --- 复制 ---
  function handleCopy(e) {
    const btn = e.currentTarget;
    const inputId = btn.dataset.inputId;
    if (inputId) {
      const input = document.getElementById(inputId);
      if (input) copyToClipboard(input.value);
    } else {
      const url = btn.dataset.url || '';
      if (url) copyToClipboard(url);
    }
  }

  function copyToClipboard(text) {
    if (!text) {
      showToast('没有可复制的内容', 'error');
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      showToast('已复制到剪贴板', 'success');
    }).catch(() => {
      // fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('已复制到剪贴板', 'success');
    });
  }

  // --- 工具函数 ---
  function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
  }

  function formatSize(bytes) {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDate(dateStr) {
    try {
      const d = new Date(dateStr);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hour = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return ${year}-- :;
    } catch {
      return dateStr;
    }
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = 	oast ;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // --- 启动 ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

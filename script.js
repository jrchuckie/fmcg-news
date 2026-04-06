// FMCG News Frontend
// Loads news from the generated JSON file

const NEWS_FILE = 'news/news.json';

async function loadNews() {
  const grid = document.getElementById('newsGrid');
  const lastUpdatedEl = document.getElementById('lastUpdated');
  
  try {
    const response = await fetch(NEWS_FILE);
    if (!response.ok) throw new Error('Failed to load news');
    
    const data = await response.json();
    
    // Update last updated time
    if (data.generated_at) {
      const date = new Date(data.generated_at);
      const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      };
      lastUpdatedEl.textContent = date.toLocaleString('zh-CN', options);
    }
    
    // Render news cards
    if (!data.articles || data.articles.length === 0) {
      grid.innerHTML = `
        <div class="error">
          <div class="error-icon">📭</div>
          <p class="error-message">暂无资讯</p>
        </div>
      `;
      return;
    }
    
    grid.innerHTML = data.articles.map(article => `
      <article class="news-card">
        <div class="card-header">
          <span class="source-badge">${escapeHtml(article.source)}</span>
          <span class="card-date">${formatDate(article.published)}</span>
        </div>
        <h2 class="news-title">
          <a href="${escapeHtml(article.url)}" target="_blank" rel="noopener">
            ${escapeHtml(article.title)}
          </a>
        </h2>
        ${article.summary ? `<p class="news-summary">${escapeHtml(article.summary)}</p>` : ''}
        <div class="card-footer">
          <a href="${escapeHtml(article.url)}" target="_blank" rel="noopener" class="read-more">
            阅读原文 →
          </a>
        </div>
      </article>
    `).join('');
    
  } catch (error) {
    console.error('Error loading news:', error);
    grid.innerHTML = `
      <div class="error">
        <div class="error-icon">⚠️</div>
        <p class="error-message">加载资讯失败</p>
        <p style="font-size: 13px; color: #999;">请稍后刷新重试</p>
      </div>
    `;
  }
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffHours < 1) return '刚刚';
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;
  
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric'
  });
}

// Load on page load
document.addEventListener('DOMContentLoaded', loadNews);

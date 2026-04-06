/**
 * FMCG News Scraper
 * Fetches latest news from various RSS feeds and generates news.json
 */

const Parser = require('rss-parser');
const fs = require('fs');
const path = require('path');

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'FMCG-News-Aggregator/1.0'
  }
});

// RSS Feed sources - FMCG & Food Industry
const FEEDS = [
  {
    name: 'Just Food',
    url: 'https://www.just-food.com/feed/',
    category: '食品'
  }
];

// Fallback feeds - broader business/consumer news
const FALLBACK_FEEDS = [
  {
    name: 'BBC Business',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    category: '财经'
  },
  {
    name: 'Reuters Business',
    url: 'https://feeds.reuters.com/reuters/businessNews',
    category: '财经'
  },
  {
    name: 'FT Business',
    url: 'https://www.ft.com/business?format=rss',
    category: '财经'
  },
  {
    name: 'CNBC Business',
    url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html',
    category: '财经'
  }
];

// Chinese translations for categories
const CATEGORY_MAP = {
  'Food': '食品',
  'Retail': '零售',
  'Beverage': '饮料',
  'Technology': '科技',
  'Supply Chain': '供应链'
};

async function fetchFeed(feed) {
  try {
    console.log(`Fetching ${feed.name}...`);
    const result = await parser.parseURL(feed.url);
    
    return (result.items || []).slice(0, 5).map(item => ({
      title: item.title || '无标题',
      url: item.link || item.guid || '',
      summary: cleanSummary(item.contentSnippet || item.content || item.summary || ''),
      published: item.pubDate || item.isoDate || new Date().toISOString(),
      source: feed.name,
      category: feed.category
    }));
  } catch (error) {
    console.error(`Error fetching ${feed.name}: ${error.message}`);
    return [];
  }
}

function cleanSummary(text) {
  if (!text) return '';
  // Remove HTML tags
  let clean = text.replace(/<[^>]+>/g, '');
  // Remove extra whitespace
  clean = clean.replace(/\s+/g, ' ').trim();
  // Truncate
  if (clean.length > 200) {
    clean = clean.substring(0, 200) + '...';
  }
  return clean;
}

async function scrape() {
  console.log('Starting FMCG news scrape...\n');
  
  const allArticles = [];
  
  // Fetch all feeds in parallel
  const results = await Promise.all(FEEDS.map(feed => fetchFeed(feed)));
  
  // Flatten and sort by date
  results.forEach(articles => {
    allArticles.push(...articles);
  });
  
  // If no articles, try fallback feeds
  if (allArticles.length === 0) {
    console.log('\nMain feeds returned no articles, trying fallbacks...');
    const fallbackResults = await Promise.all(FALLBACK_FEEDS.map(feed => fetchFeed(feed)));
    fallbackResults.forEach(articles => {
      allArticles.push(...articles);
    });
  }
  
  // Sort by published date (newest first)
  allArticles.sort((a, b) => {
    const dateA = new Date(a.published);
    const dateB = new Date(b.published);
    return dateB - dateA;
  });
  
  // Remove duplicates by URL
  const seen = new Set();
  const uniqueArticles = allArticles.filter(article => {
    if (seen.has(article.url)) return false;
    seen.add(article.url);
    return true;
  });
  
  // Take top 20
  const finalArticles = uniqueArticles.slice(0, 20);
  
  // Generate output
  const output = {
    generated_at: new Date().toISOString(),
    source_count: FEEDS.length,
    article_count: finalArticles.length,
    articles: finalArticles
  };
  
  // Write to file
  const outputPath = path.join(__dirname, 'news', 'news.json');
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  
  console.log(`\n✓ Scraped ${finalArticles.length} articles from ${FEEDS.length} sources`);
  console.log(`  Output: ${outputPath}`);
}

scrape().catch(console.error);

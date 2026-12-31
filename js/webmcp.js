// Lets AI agents built into the browser search and read mybone.health (WebMCP).
// Read-only. Does nothing in browsers without WebMCP.
(function () {
  'use strict';
  // The API has moved twice: toolManager is the newest draft, document.modelContext
  // is what Chrome runs now, and navigator.modelContext is the original name.
  var manager = window.toolManager && typeof window.toolManager.registerTool === 'function' ? window.toolManager : null;
  var legacy = [document.modelContext, navigator.modelContext].find(function (c) {
    return c && typeof c.registerTool === 'function';
  });
  if (!manager && !legacy) return;

  var NOTE = "Patient education by Lisa Pocius, MD. Not medical advice, and not a substitute for the reader's own clinician.";
  var pages;
  function get(path) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error('Could not load ' + path);
      return r;
    });
  }
  function loadPages() {
    pages = pages || get('/agent-index.json').then(function (r) { return r.json(); }).then(function (d) { return d.pages; })
      .catch(function (e) { pages = null; throw e; });
    return pages;
  }

  function searchArticles(input) {
    var words = (String((input && input.query) || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []).map(function (w) {
      return w.length > 3 ? w.replace(/s+$/, '') : w;
    }).filter(function (w, i, all) { return all.indexOf(w) === i; });
    var limit = Math.max(1, Math.min(10, parseInt(input && input.limit, 10) || 5));
    return loadPages().then(function (list) {
      var results = list.map(function (p) {
        var score = 0;
        words.forEach(function (w) {
          if (p.title.toLowerCase().includes(w)) score += 5;
          if (p.description.toLowerCase().includes(w)) score += 2;
          if (p.headings.join(' ').toLowerCase().includes(w)) score += 1;
        });
        return { score: score, page: { title: p.title, url: p.url, description: p.description } };
      }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score; })
        .slice(0, limit).map(function (x) { return x.page; });
      return JSON.stringify({ results: results, note: NOTE });
    });
  }
  function getArticle(input) {
    var url = String((input && input.url) || '').trim().replace(/[?#].*$/, '');
    return loadPages().then(function (list) {
      var page = list.find(function (p) { return p.url === url; });
      if (!page) return 'No page at that URL. Use a URL returned by search_articles.';
      return get(page.markdown).then(function (r) { return r.text(); }).then(function (t) { return NOTE + '\n\n' + t; });
    });
  }
  function getBooks() {
    return get('/llms.txt').then(function (r) { return r.text(); }).then(function (t) {
      return t.split(/^## Book$/m)[1].split(/^## /m)[0].trim();
    });
  }

  function register(name, title, description, properties, required, execute) {
    var details = {
      title: title,
      description: description,
      inputSchema: { type: 'object', properties: properties, required: required },
      annotations: { readOnlyHint: true }
    };
    try {
      var done = manager
        ? manager.registerTool({ name: name, naturalLanguageProperties: Object.assign({ outputSchema: { type: 'string' } }, details), execute: execute })
        : legacy.registerTool(Object.assign({ name: name, execute: execute }, details));
      Promise.resolve(done).catch(function (e) { console.warn('WebMCP:', e); });
    } catch (e) { console.warn('WebMCP:', e); }
  }

  register('search_articles', 'Search bone health articles',
    'Search mybone.health for osteoporosis and bone health pages by topic. Returns titles, URLs and summaries. ' + NOTE,
    {
      query: { type: 'string', description: 'Topic or keywords, such as "protein after a fracture"' },
      limit: { type: 'integer', description: 'How many results to return, 1 to 10. The default is 5.', minimum: 1, maximum: 10 }
    }, ['query'], searchArticles);
  register('get_article', 'Read a page',
    'Get the full text of one mybone.health page as Markdown. Use a URL returned by search_articles. ' + NOTE,
    { url: { type: 'string', description: 'Full page URL on mybone.health' } }, ['url'], getArticle);
  register('get_books', 'Books by Lisa Pocius, MD',
    'List the osteoporosis books by Lisa Pocius, MD, with formats, ISBNs and where to buy.',
    {}, [], getBooks);
})();

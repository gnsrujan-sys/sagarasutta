import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    open: false,
    host: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  plugins: [
    {
      name: 'api-dev-server-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, 'http://localhost:3000');
          
          // 1. Check for legacy ?news=<id>
          if (url.pathname === '/' && url.searchParams.has('news')) {
            const newsId = url.searchParams.get('news');
            const { findArticleByIdOrSlug } = await import('./api/_db.js');
            const art = findArticleByIdOrSlug(newsId);
            const slug = art ? (art.slug ? `${art.slug}-${art.id}` : art.id) : newsId;
            res.writeHead(301, { Location: `/news/${slug}` });
            return res.end();
          }

          // 2. Check for /news/:slugOrId
          if (url.pathname.startsWith('/news/')) {
            const { default: articleHandler } = await import('./api/article.js');
            return articleHandler(req, res);
          }

          // 3. Check for /sitemap.xml
          if (url.pathname === '/sitemap.xml') {
            const { default: sitemapHandler } = await import('./api/sitemap.js');
            return sitemapHandler(req, res);
          }

          // 4. Check for /api/articles
          if (url.pathname.startsWith('/api/articles')) {
            const { default: articlesHandler } = await import('./api/articles.js');
            return articlesHandler(req, res);
          }

          // 5. Check for /api/article
          if (url.pathname.startsWith('/api/article')) {
            const { default: articleHandler } = await import('./api/article.js');
            return articleHandler(req, res);
          }

          next();
        });
      }
    }
  ]
});

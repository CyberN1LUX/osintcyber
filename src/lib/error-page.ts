export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: oklch(0.118 0.014 260); color: oklch(0.965 0.01 260); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; border: 1px solid oklch(1 0 0 / 8%); border-radius: 0.75rem; background: oklch(0.168 0.018 260 / 68%); }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; color: oklch(0.965 0.01 260); }
      p { color: oklch(0.62 0.02 260); margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: oklch(0.7 0.145 195); color: oklch(0.118 0.014 260); }
      .secondary { background: oklch(1 0 0 / 5%); color: oklch(0.965 0.01 260); border-color: oklch(1 0 0 / 8%); }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}

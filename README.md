# nathwn12.github.io — Nathaniel Nikolai Ladero, AI Forward Engineer

**Live site:** [https://nathwn12.github.io](https://nathwn12.github.io) · **Source:** [github.com/nathwn12/nathwn12.github.io](https://github.com/nathwn12/nathwn12.github.io) · **Issues:** [open an issue](https://github.com/nathwn12/nathwn12.github.io/issues)

The portfolio of Nathaniel Nikolai Ladero, an AI Forward Engineer building MCP servers, browser and desktop agents, and retrieval tooling — with a .NET backend background and remote from the Philippines. One page carries the resume, the flagship repos with measured signals, and the work itself; there is no separate marketing layer to maintain.

## Stack

React and TypeScript, built with Vite and Tailwind CSS, run and installed with Bun. The production build refreshes public repo stats and pre-renders the home, project, and AI routes before writing the static site to `dist/`. Deploys to GitHub Pages from `main` via `.github/workflows/deploy.yml`.

## Develop locally

From the repo root (Bun is the package manager; Node is only needed by the build scripts):

```sh
bun install --frozen-lockfile
bun run dev      # local dev server
bun run build    # production site into dist/
bun run check    # typecheck + tests (the CI gate)
```

## Flagship work linked from the site

- [shimmering](https://github.com/nathwn12/shimmering) — never-breaks launchers for moving AI/MCP upstreams.
- [hand](https://github.com/nathwn12/hand) — one MCP server for headless Chrome and the Windows desktop.
- [gladius](https://github.com/nathwn12/gladius) — headless browser for agents over MCP/CDP.
- [puppet](https://github.com/nathwn12/puppet) — drive Windows apps over MCP without stealing focus.
- [tinypowers](https://github.com/nathwn12/tinypowers) — one-binary task router for AI agents.
- [super-agency](https://github.com/nathwn12/super-agency) — a complete AI agency of specialist agents.
- [spotify-playlist-to-youtube](https://github.com/nathwn12/spotify-playlist-to-youtube) — public Spotify playlists into YouTube Music, no API key.

## License

Released under the MIT License. See [LICENSE](LICENSE) for the full text.

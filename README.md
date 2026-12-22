# Personal website rebuild

The repository root is the starting point for the rebuild. The previous Next.js site is preserved in [`archive/v1/`](archive/v1/), including its source, content, assets, documentation, and dependency lockfile.

To run the archived site locally:

```sh
cd archive/v1
npm ci
npm run dev
```

Run `npm run build` from the same directory to build the archived site for production. The existing Vercel deployment can continue to use `main` while the rebuild happens on this branch.

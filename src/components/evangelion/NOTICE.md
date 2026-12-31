# EVA-UI

The files in this folder are from [EVA-UI](https://www.ff.bio/ui/evangelion).
The license is MIT, as shown on the
[installation page](https://www.ff.bio/ui/evangelion/docs/installation).

The shadcn CLI copied the files. To get a newer version of a component, run:

```sh
npx shadcn@latest add @eva/<name> --overwrite
```

Local changes:

- `fonts.ts` is our own file. The original needs Next.js.
- `styles/eva-fonts.css` is a new file.

Do not change the other files. Put site styles in `src/app.css`.
After an update, restore `fonts.ts` and set the exact `@ui-sdk/*` versions in
`package.json` again, because the CLI changes them.

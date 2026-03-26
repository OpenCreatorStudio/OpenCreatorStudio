# OpenCreatorStudio

**[OpenCreatorStudio.ai](https://opencreatorstudio.ai/)**

A private, browser-based AI media studio for Power Users, Artists and anyone who wants one place to manage all their AI media generation needs. Generate and edit images and videos using your own API keys — no backend, no accounts, no tracking.

## Features

- **Image Generation** — Create images with Google Gemini, OpenAI, Grok, and OpenRouter (FLUX, Seedream, Riverflow, and more)
- **Image Editing** — Edit existing images with AI-powered inpainting and modifications
- **Video Generation** — Create videos with Google Veo and OpenAI Sora
- **Character Sheets & Faces** — Specialized generation modes for character design
- **Gallery** — Browse, manage, and download your generation history
- **Privacy First** — All data (prompts, settings, generated media) is stored entirely on your device in IndexedDB
- **No Backend** — Runs 100% in the browser. API calls go directly from your browser to the providers

## Future plans

- [ ] Advanced video features (options, video input, extension, etc.)
- [ ] LLM-enhanced prompt generation
- [ ] More AI providers and local model support
- [ ] Image editing tools (crop, mask, inpaint, resize)
- [ ] Background prompt queue
- [ ] More...

## Prerequisites

- [Node.js](https://nodejs.org/) v20 or later
- API key(s) from one or more supported providers:
  - [Google AI Studio](https://aistudio.google.com/apikey) (Gemini, Veo)
  - [OpenAI](https://platform.openai.com/api-keys) (GPT Image, Sora)
  - [xAI](https://console.x.ai/) (Grok)
  - [OpenRouter](https://openrouter.ai/keys) (multi-provider access)

## Getting Started

```bash
# Clone the repository
git clone https://github.com/OpenCreatorStudio/OpenCreatorStudio.git
cd OpenCreatorStudio

# Install dependencies
npm install

# Start the dev server
npm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser. Go to **Settings** (gear icon in the toolbar) and add your API key(s).

## Scripts

| Command            | Description                         |
| ------------------ | ----------------------------------- |
| `npm start`        | Dev server on http://localhost:4200 |
| `npm run build`    | Production build                    |
| `npm run watch`    | Build with file watching            |
| `npm test`         | Run tests                           |
| `npm run prettier` | Format code with Prettier           |

## Tech Stack

- [Angular](https://angular.dev/) 21
- [Angular Material](https://material.angular.io/) 3
- [TypeScript](https://www.typescriptlang.org/) 5.9
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) via [idb](https://github.com/nicolo-ribaudo/idb)

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

This project is licensed under the [MIT License](LICENSE).

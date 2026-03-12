# Singleplayer Platform Game v2

A browser-based platformer game built with Phaser 3 and TypeScript. Guide your character through levels, navigate platforms, and overcome challenges in this engaging 2D platformer experience.

## 🎮 Play Now

**Live Game:** https://lipton-green-tea.github.io/singleplayer-platform-game-v2/

The game is deployed and running on GitHub Pages. Open the link above in your browser to start playing!

## 📋 How to Play

- **Arrow Keys** or **A/D** - Move left and right
- **Spacebar** or **W** - Jump
- **Objective** - Reach the goal and complete the level
- **Platforms** - Jump across platforms to reach new areas
- **Gravity** - Use physics to your advantage and avoid falling

## 🛠️ Tech Stack

- **Game Engine:** [Phaser 3](https://phaser.io/) - A fast, free, and fun 2D game framework
- **Language:** [TypeScript](https://www.typescriptlang.org/) - Typed superset of JavaScript
- **Build Tool:** [Vite](https://vitejs.dev/) - Next generation frontend tooling
- **Node.js Version:** 18+
- **Package Manager:** npm

## 🚀 Local Development

### Prerequisites

- Node.js 18 or higher
- npm (comes with Node.js)

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/lipton-green-tea/singleplayer-platform-game-v2.git
   cd singleplayer-platform-game-v2
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   The game will open at `http://localhost:5173`

4. **Build for production**
   ```bash
   npm run build
   ```
   This creates an optimized build in the `dist/` directory.

5. **Preview production build**
   ```bash
   npm run preview
   ```

## 📦 Project Structure

```
singleplayer-platform-game-v2/
├── src/
│   ├── main.ts                 # Game initialization and Phaser config
│   ├── scenes/
│   │   ├── BootScene.ts        # Asset loading and game setup
│   │   └── GameScene.ts        # Main game logic and gameplay
│   └── entities/
│       └── [Entity classes]    # Game objects and mechanics
├── index.html                   # Entry point HTML
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript configuration
├── package.json                # Project dependencies
└── dist/                        # Build output (generated)
```

## 🔄 Deployment

This project uses **GitHub Actions** for continuous deployment to GitHub Pages.

### Deployment Process

- **Trigger:** Automatically deploys when code is pushed to the `main` branch
- **Build:** TypeScript is compiled and the Vite project is built
- **Output:** The `dist/` folder is deployed to GitHub Pages
- **Live URL:** https://lipton-green-tea.github.io/singleplayer-platform-game-v2/

View the workflow configuration in `.github/workflows/deploy.yml`

### Manual Deployment

The project is configured for automatic deployment via GitHub Actions. The workflow:
1. Checks out the code
2. Sets up Node.js 18
3. Installs dependencies
4. Compiles TypeScript and builds with Vite
5. Deploys the `dist/` folder to GitHub Pages

## ✅ Browser Compatibility

Verified to run on:
- ✅ **Chrome** - Latest version
- ✅ **Firefox** - Latest version
- ✅ **Safari** - Latest version
- ✅ **Edge** - Chromium-based versions

The game uses WebGL for rendering (with Canvas fallback) and is optimized for modern browsers.

## 🎯 Features

- Full platformer mechanics with gravity and jumping
- Responsive controls and smooth animations
- Multiple levels and challenging gameplay
- Optimized performance for smooth gameplay
- Cross-browser compatible

## 📝 Development Notes

- Built with ES modules and modern JavaScript
- TypeScript ensures type safety during development
- Vite's hot module replacement (HMR) for instant feedback during development
- Production build is optimized and minified

## 🐛 Troubleshooting

### Game not loading
- Clear your browser cache (Ctrl+Shift+Delete or Cmd+Shift+Delete)
- Try a different browser
- Check console for errors (F12 → Console tab)

### Performance issues
- Close unnecessary browser tabs
- Try fullscreen mode (F11)
- Reduce other background applications

### Deployment not updating
- GitHub Pages may take up to 1-2 minutes to update
- Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
- Check the GitHub Actions workflow status in the repository

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to fork and submit pull requests.

---

**Repository:** https://github.com/lipton-green-tea/singleplayer-platform-game-v2

Enjoy the game! 🎮
